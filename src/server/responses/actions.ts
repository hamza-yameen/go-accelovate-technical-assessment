"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { geocode } from "@/server/geocoding/geocode";
import { buildResourceFields } from "@/server/services/resource-display";
import type { Answers, CardMapping, SnapshotField } from "@/types/survey";

type Result = { error?: string; resourceId?: string; located?: boolean };

const ALREADY_REVIEWED = { error: "This response has already been reviewed." };

function cleanNote(note: unknown) {
  return typeof note === "string" && note.trim() ? note.trim().slice(0, 1000) : null;
}

function refresh() {
  revalidatePath("/admin/survey/responses", "layout");
  revalidatePath("/admin/resources");
}

// Approving publishes the response as a live resource.
export async function approveResponse(id: string, note?: string): Promise<Result> {
  const admin = await requireAdmin("reviewResponses");

  const response = await prisma.surveyResponse.findUnique({
    where: { id: String(id) },
    include: { version: true, survey: { select: { cardMapping: true } } },
  });
  if (!response) return { error: "This response no longer exists." };
  if (response.status !== "PENDING") return ALREADY_REVIEWED;

  const { name, searchText, displayData } = buildResourceFields(
    response.version.fields as SnapshotField[],
    (response.survey.cardMapping ?? {}) as CardMapping,
    response.answers as Answers,
  );

  // Outside the transaction: a slow network call shouldn't hold database locks.
  // If it fails, the resource is still approved, just without a location ("no distance").
  const location = displayData.address ? await geocode(displayData.address) : null;

  try {
    const resource = await prisma.$transaction(async (tx) => {
      // Only flips a response that is still pending, so two admins approving at once
      // can't both win. The unique sourceResponseId is a second guard.
      const { count } = await tx.surveyResponse.updateMany({
        where: { id: response.id, status: "PENDING" },
        data: {
          status: "APPROVED",
          reviewerId: admin.id,
          reviewedAt: new Date(),
          reviewNote: cleanNote(note),
        },
      });
      if (count === 0) return null;

      return tx.resource.create({
        data: {
          sourceResponseId: response.id,
          name,
          searchText,
          displayData,
          latitude: location?.latitude ?? null,
          longitude: location?.longitude ?? null,
          categories: {
            create: displayData.categories.map((categoryName) => ({
              category: {
                connectOrCreate: { where: { name: categoryName }, create: { name: categoryName } },
              },
            })),
          },
        },
      });
    });
    if (!resource) return ALREADY_REVIEWED;

    refresh();
    return { resourceId: resource.id, located: Boolean(location) };
  } catch (error) {
    // P2002: a resource for this response already exists.
    if ((error as { code?: string }).code === "P2002") return ALREADY_REVIEWED;
    throw error;
  }
}

export async function rejectResponse(id: string, note?: string): Promise<Result> {
  const admin = await requireAdmin("reviewResponses");

  const { count } = await prisma.surveyResponse.updateMany({
    where: { id: String(id), status: "PENDING" },
    data: {
      status: "REJECTED",
      reviewerId: admin.id,
      reviewedAt: new Date(),
      reviewNote: cleanNote(note),
    },
  });
  if (count === 0) return ALREADY_REVIEWED;

  refresh();
  return {};
}
