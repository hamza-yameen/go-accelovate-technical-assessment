import { headers } from "next/headers";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { readImage } from "@/server/storage/images";

// Serves uploaded images. Names are random UUIDs, so they can't be guessed.
export async function GET(_request: Request, { params }: RouteContext<"/api/files/[...path]">) {
  // Generous: a page of results loads up to 10 images, and browsers cache them for a year.
  if (!rateLimit(`files:${clientIp(await headers())}`, 300, 60_000)) {
    return Response.json({ error: "Too many requests. Please slow down." }, { status: 429 });
  }
  const { path } = await params;
  const image = path.length === 1 ? await readImage(path[0]) : null;
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(Buffer.from(image.bytes), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
