import { getResourceDetails } from "@/server/directory/resources";

// GET /api/public/resources/:id — every answer of an active resource, grouped by section.
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/public/resources/[id]">,
) {
  const { id } = await params;
  const details = await getResourceDetails(id);
  if (!details) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(details, { headers: { "Cache-Control": "no-store" } });
}
