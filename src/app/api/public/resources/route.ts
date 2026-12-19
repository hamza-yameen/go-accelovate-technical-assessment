import { headers } from "next/headers";
import { listResources } from "@/server/directory/resources";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { parseDirectoryQuery } from "@/validators/directory";

// GET /api/public/resources?q=&category=&sort=daily|az|za|near|far&lat=&lng=&page=
// Same query as the home page. Only active resources, 10 per page.
export async function GET(request: Request) {
  if (!rateLimit(`public-api:${clientIp(await headers())}`, 60, 60_000)) {
    return Response.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  }
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const result = await listResources(parseDirectoryQuery(params));
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
