import { listResources } from "@/server/directory/resources";
import { parseDirectoryQuery } from "@/validators/directory";

// GET /api/public/resources?q=&category=&sort=daily|az|za|near|far&lat=&lng=&page=
// Same query as the home page. Only active resources, 10 per page.
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const result = await listResources(parseDirectoryQuery(params));
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
