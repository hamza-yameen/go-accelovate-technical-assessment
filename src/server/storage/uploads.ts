import "server-only";
import { prisma } from "@/server/db/prisma-client";
import { imageExists } from "./images";

// True once a submitted response uses this image. From then on it can't be deleted
// through the public upload API, only by the admin editing that resource.
export async function isImageAttached(key: string, exceptResponseId?: string) {
  const response = await prisma.surveyResponse.findFirst({
    where: { imagePath: key, id: { not: exceptResponseId } },
    select: { id: true },
  });
  return response !== null;
}

// A form may only use an image that was really uploaded and isn't someone else's.
export async function uploadedImageError(key: string, exceptResponseId?: string) {
  if (!(await imageExists(key)) || (await isImageAttached(key, exceptResponseId))) {
    return "Please upload the image again.";
  }
  return null;
}
