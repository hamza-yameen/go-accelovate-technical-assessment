import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_MAX_BYTES } from "@/config/field-types";

// Uploads live in <project root>/uploads. On Railway, mount a volume there, or they are lost on redeploy.
const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const CONTENT_TYPES = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
type ImageExt = keyof typeof CONTENT_TYPES;

// Looks at the file's first bytes instead of trusting its name or the browser's content type.
export function detectImageType(bytes: Uint8Array): ImageExt | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);

  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith([0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8))
    return "webp"; // RIFF....WEBP
  return null;
}

export async function saveImage(file: File): Promise<{ key: string } | { error: string }> {
  if (file.size > IMAGE_MAX_BYTES) return { error: "The image must be 2 MB or smaller." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = detectImageType(bytes);
  if (!ext) return { error: "The image must be a PNG, JPG or WEBP file." };

  const key = `${randomUUID()}.${ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, key), bytes);
  return { key };
}

export async function deleteImage(key: string) {
  await unlink(path.join(UPLOAD_DIR, key)).catch(() => {});
}

export async function readImage(key: string) {
  // Only names we generate, so a request can't walk out of the folder.
  const match = /^[0-9a-f-]{36}\.(png|jpg|webp)$/.exec(key);
  if (!match) return null;
  try {
    const bytes = await readFile(path.join(UPLOAD_DIR, key));
    return { bytes, contentType: CONTENT_TYPES[match[1] as ImageExt] };
  } catch {
    return null;
  }
}
