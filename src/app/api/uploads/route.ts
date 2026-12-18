import { headers } from "next/headers";
import { IMAGE_MAX_BYTES } from "@/config/field-types";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { saveImage } from "@/server/storage/images";

const TEN_MINUTES = 10 * 60 * 1000;

// Uploads one survey image to the bucket and returns its name. The form keeps the name as the
// answer and sends it with the rest of the answers on submit.
// shortcut: images uploaded but never submitted stay in the bucket; add a cleanup job
// (delete images/ objects older than a day that no response uses) if that grows.
export async function POST(request: Request) {
  if (!rateLimit(`upload:${clientIp(await headers())}`, 20, TEN_MINUTES)) {
    return Response.json(
      { error: "Too many uploads. Please wait a few minutes." },
      { status: 429 },
    );
  }
  // Refuse obviously oversized bodies before reading them.
  if (Number(request.headers.get("content-length")) > IMAGE_MAX_BYTES + 100_000) {
    return Response.json({ error: "The image must be 2 MB or smaller." }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose an image to upload." }, { status: 400 });
  }

  try {
    const saved = await saveImage(file);
    if ("error" in saved) return Response.json({ error: saved.error }, { status: 400 });
    return Response.json({ key: saved.key, url: `/api/files/${saved.key}` }, { status: 201 });
  } catch (error) {
    console.error("Image upload failed:", error);
    return Response.json(
      { error: "We couldn't upload the image. Please try again." },
      { status: 500 },
    );
  }
}
