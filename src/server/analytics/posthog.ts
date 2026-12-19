import "server-only";
import type { DateRange } from "@/validators/dashboard";

function apiHost() {
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
  return host.replace(".i.posthog.com", ".posthog.com").replace(/\/$/, "");
}

// Misconfiguration doesn't change between requests, so say it once, not on every dashboard load.
let warned = false;
function warnOnce(message: string) {
  if (!warned) console.warn(message);
  warned = true;
}

const sqlTime = (date: Date) =>
  `toDateTime('${date.toISOString().slice(0, 19).replace("T", " ")}')`;

export async function countSessions(range: DateRange): Promise<number | null> {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const project = process.env.POSTHOG_PROJECT_ID;
  if (!key || !project) return null;
  if (key.startsWith("phc_")) {
    warnOnce("POSTHOG_PERSONAL_API_KEY is a project key (phc_). Use a personal API key (phx_).");
    return null;
  }

  const where = [
    "notEmpty(properties.$session_id)",
    range.from && `timestamp >= ${sqlTime(range.from)}`,
    range.to && `timestamp < ${sqlTime(range.to)}`,
  ].filter(Boolean);

  try {
    const response = await fetch(`${apiHost()}/api/projects/${project}/query/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: {
          kind: "HogQLQuery",
          query: `SELECT count(DISTINCT properties.$session_id) FROM events WHERE ${where.join(" AND ")}`,
        },
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    const data = (await response.json()) as { results?: [[number]] };
    const count = Number(data.results?.[0]?.[0]);
    return Number.isFinite(count) ? count : null;
  } catch (error) {
    // The dashboard already shows "unavailable"; a warning is enough here.
    console.warn("PostHog sessions query failed:", error instanceof Error ? error.message : error);
    return null;
  }
}
