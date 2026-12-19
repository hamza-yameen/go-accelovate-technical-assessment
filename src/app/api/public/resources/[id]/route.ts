import { headers } from "next/headers";
import { getResourceDetails } from "@/server/directory/resources";
import { clientIp, rateLimit } from "@/server/security/rate-limit";

// GET /api/public/resources/:id — every answer of an active resource, grouped by section.
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/public/resources/[id]">,
) {
  if (!rateLimit(`public-api:${clientIp(await headers())}`, 60, 60_000)) {
    return Response.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  }
  const { id } = await params;
  const details = await getResourceDetails(id);
  if (!details) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(details, { headers: { "Cache-Control": "no-store" } });
}
