import posthog from "posthog-js";

export function trackCategory(category: string, source: string) {
  if (posthog.__loaded) posthog.capture("category_selected", { category, source });
  fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category }),
    keepalive: true,
  }).catch(() => { });
}
