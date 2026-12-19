"use server";

import { logAction } from "@/server/audit/log";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { geocode } from "@/server/geocoding/geocode";
import { invalidateResources } from "@/server/resources/cache";
import { buildResourceFields, categoryLinks } from "@/server/services/resource-display";
import { deleteImage } from "@/server/storage/images";
import { uploadedImageError } from "@/server/storage/uploads";
import type { SubmitResult } from "@/server/surveys/submit";
import type { CardMapping, DisplayData, FormField, SnapshotField } from "@/types/survey";
import { answersSchema, fieldErrors } from "@/validators/answers";

const NOT_FOUND = { error: "This resource no longer exists." };

export async function updateResource(id: string, formData: FormData): Promise<SubmitResult> {
  const admin = await requireAdmin("manageResources");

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
  if (!parsed.success) {
    return { error: "Some answers need fixing.", fieldErrors: fieldErrors(parsed.error) };
  }
  const answers = parsed.data;

  // The image answer is the name of an uploaded file: the current one, a new upload, or none.
  const imageField = fields.find((f) => f.type === "IMAGE");
  const imageKey = imageField ? answers[imageField.key]?.value : undefined;
  const imagePath = typeof imageKey === "string" ? imageKey : null;
  if (imageField && imagePath && imagePath !== response.imagePath) {
    const imageError = await uploadedImageError(imagePath, response.id);
    if (imageError) {
      return { error: imageError, fieldErrors: { [imageField.key]: imageError } };
    }
  }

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
  // The old image belonged only to this response, so once it's replaced or removed it can go.
  if (response.imagePath && imagePath !== response.imagePath) await deleteImage(response.imagePath);

  await logAction(admin, "RESOURCE_UPDATED", `Edited resource "${name}"`, {
    type: "resource",
    id: resource.id,
  });
  invalidateResources();
  return { ok: true };
}

// Inactive resources stay in the admin but disappear from the home page at once.
export async function setResourceActive(
  id: string,
  isActive: boolean,
): Promise<{ error?: string }> {
  const admin = await requireAdmin("manageResources");
  const { count } = await prisma.resource.updateMany({
    where: { id: String(id) },
    data: { isActive: Boolean(isActive) },
  });
  if (count === 0) return NOT_FOUND;
  const resource = await prisma.resource.findUnique({
    where: { id: String(id) },
    select: { name: true },
  });
  await logAction(
    admin,
    isActive ? "RESOURCE_ACTIVATED" : "RESOURCE_INACTIVATED",
    `${isActive ? "Activated" : "Inactivated"} resource "${resource?.name ?? id}"`,
    { type: "resource", id: String(id) },
  );
  invalidateResources();
  return {};
}

// Removes the resource from the directory. The approved response stays as the record of
// what was submitted, and its image is kept with it.
export async function deleteResource(id: string): Promise<{ error?: string }> {
  const admin = await requireAdmin("manageResources");
  // Read the name first: after the delete there's nothing left to name in the log.
  const resource = await prisma.resource.findUnique({
    where: { id: String(id) },
    select: { name: true },
  });
  const { count } = await prisma.resource.deleteMany({ where: { id: String(id) } });
  if (count === 0) return NOT_FOUND;
  await logAction(admin, "RESOURCE_DELETED", `Deleted resource "${resource?.name ?? id}"`, {
    type: "resource",
    id: String(id),
  });
  invalidateResources();
  return {};
}
