import "server-only";
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { IMAGE_MAX_BYTES } from "@/config/field-types";
import { IMAGE_KEY } from "@/validators/answers";
import { CONTENT_TYPES, detectImageType, type ImageExt } from "./image-type";
import { BUCKET, s3 } from "./s3";

const objectKey = (key: string) => `images/${key}`;

export async function saveImage(file: File): Promise<{ key: string } | { error: string }> {
  if (file.size > IMAGE_MAX_BYTES) return { error: "The image must be 2 MB or smaller." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = detectImageType(bytes);
  if (!ext) return { error: "The image must be a PNG, JPG or WEBP file." };

  const key = `${randomUUID()}.${ext}`;
  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: objectKey(key),
      Body: bytes,
      ContentType: CONTENT_TYPES[ext],
    }),
  );
  return { key };
}

export async function deleteImage(key: string) {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: objectKey(key) })).catch((error) => {
    console.warn("Image delete failed:", (error as Error).name);
  });
}

export async function readImage(key: string) {
  const match = IMAGE_KEY.exec(key);
  if (!match) return null;
  try {
    const object = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: objectKey(key) }));
    if (!object.Body) return null;
    const bytes = await object.Body.transformToByteArray();
    return { bytes, contentType: CONTENT_TYPES[match[1] as ImageExt] };
  } catch (error) {
    if ((error as Error).name === "NoSuchKey") return null;
    throw error;
  }
}

export async function imageExists(key: string) {
  if (!IMAGE_KEY.test(key)) return false;
  try {
    await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: objectKey(key) }));
    return true;
  } catch (error) {
    if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404) {
      return false;
    }
    throw error;
  }
}
