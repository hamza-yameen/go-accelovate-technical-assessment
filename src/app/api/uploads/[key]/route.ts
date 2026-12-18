import { headers } from "next/headers";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { deleteImage } from "@/server/storage/images";
import { isImageAttached } from "@/server/storage/uploads";
import { IMAGE_KEY } from "@/validators/answers";

const TEN_MINUTES = 10 * 60 * 1000;

// "Remove" on the form. Only for images not yet used by a submitted response, so nobody
// can delete a published resource's photo by guessing or copying its name.
export async function DELETE(_request: Request, { params }: RouteContext<"/api/uploads/[key]">) {
  if (!rateLimit(`upload:${clientIp(await headers())}`, 20, TEN_MINUTES)) {
    return Response.json(
      { error: "Too many requests. Please wait a few minutes." },
      { status: 429 },
    );
  }
  const { key } = await params;
  if (!IMAGE_KEY.test(key)) return Response.json({ error: "Not found." }, { status: 404 });
  if (await isImageAttached(key)) {
    return Response.json({ error: "This image is in use and can't be deleted." }, { status: 409 });
  }

  await deleteImage(key);
  return new Response(null, { status: 204 });
}
