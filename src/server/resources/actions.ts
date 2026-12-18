"use server";

import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { geocode } from "@/server/geocoding/geocode";
import { invalidateResources } from "@/server/resources/cache";
import { buildResourceFields, categoryLinks } from "@/server/services/resource-display";
import { deleteImage, saveImage } from "@/server/storage/images";
import type { SubmitResult } from "@/server/surveys/submit";
import type { CardMapping, DisplayData, FormField, SnapshotField } from "@/types/survey";
import { answersSchema, fieldErrors, imageError } from "@/validators/answers";

const NOT_FOUND = { error: "This resource no longer exists." };

export async function updateResource(id: string, formData: FormData): Promise<SubmitResult> {
  await requireAdmin("manageResources");

  const resource = await prisma.resource.findUnique({
    where: { id: String(id) },
    include: {
      sourceResponse: { include: { version: true, survey: { select: { cardMapping: true } } } },
    },
  });
  if (!resource) return NOT_FOUND;
  const response = resource.sourceResponse;
  const fields = response.version.fields as FormField[];

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("answers")));
  } catch {
    return { error: "We couldn't read the answers. Please try again." };
  }

  const parsed = answersSchema(fields).safeParse(raw);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);

  const imageField = fields.find((f) => f.type === "IMAGE");
  const upload = formData.get("image");
  const file = upload instanceof File && upload.size > 0 ? upload : null;
  const fileError = imageField && file && imageError(imageField, file);
  if (imageField && fileError) errors[imageField.key] = fileError;

  if (!parsed.success || Object.keys(errors).length > 0) {
    return { error: "Some answers need fixing.", fieldErrors: errors };
  }

  // Keep the stored image unless a new one was uploaded.
  const answers = parsed.data;
  let imagePath = response.imagePath;
  if (imageField && file) {
    const saved = await saveImage(file);
    if ("error" in saved) {
      return { error: saved.error, fieldErrors: { [imageField.key]: saved.error } };
    }
    imagePath = saved.key;
  }
  if (imageField && imagePath) answers[imageField.key] = { value: imagePath };

  const { name, searchText, displayData } = buildResourceFields(
    fields as SnapshotField[],
    (response.survey.cardMapping ?? {}) as CardMapping,
    answers,
  );

  // Geocode again only when the address changed, or when the last attempt failed.
  const oldAddress = (resource.displayData as DisplayData).address;
  const keepLocation = displayData.address === oldAddress && resource.latitude !== null;
  const location = keepLocation
    ? { latitude: resource.latitude, longitude: resource.longitude }
    : displayData.address
      ? await geocode(displayData.address)
      : null;

  try {
    await prisma.$transaction([
      prisma.surveyResponse.update({
        where: { id: response.id },
        data: { answers, imagePath },
      }),
      prisma.resource.update({
        where: { id: resource.id },
        data: {
          name,
          searchText,
          displayData,
          latitude: location?.latitude ?? null,
          longitude: location?.longitude ?? null,
          categories: { deleteMany: {}, create: categoryLinks(displayData.categories) },
        },
      }),
    ]);
  } catch (error) {
    if (imagePath !== response.imagePath && imagePath) await deleteImage(imagePath);
    throw error;
  }
  // The replaced image belonged only to this response, so it can go.
  if (response.imagePath && imagePath !== response.imagePath) await deleteImage(response.imagePath);

  invalidateResources();
  return { ok: true };
}

// Inactive resources stay in the admin but disappear from the home page at once.
export async function setResourceActive(
  id: string,
  isActive: boolean,
): Promise<{ error?: string }> {
  await requireAdmin("manageResources");
  const { count } = await prisma.resource.updateMany({
    where: { id: String(id) },
    data: { isActive: Boolean(isActive) },
  });
  if (count === 0) return NOT_FOUND;
  invalidateResources();
  return {};
}

// Removes the resource from the directory. The approved response stays as the record of
// what was submitted, and its image is kept with it.
export async function deleteResource(id: string): Promise<{ error?: string }> {
  await requireAdmin("manageResources");
  const { count } = await prisma.resource.deleteMany({ where: { id: String(id) } });
  if (count === 0) return NOT_FOUND;
  invalidateResources();
  return {};
}
