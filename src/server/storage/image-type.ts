export const CONTENT_TYPES = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
export type ImageExt = keyof typeof CONTENT_TYPES;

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
