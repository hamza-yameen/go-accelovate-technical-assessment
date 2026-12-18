"use server";

import { headers } from "next/headers";
import { prisma } from "@/server/db/prisma-client";
import { sendNewResponse } from "@/server/email/emails";
import { emailAdmins, notifyAdmins } from "@/server/notifications/notify";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { deleteImage, saveImage } from "@/server/storage/images";
import { responseTitle } from "@/server/services/resource-display";
import type { CardMapping, FormField } from "@/types/survey";
import { answersSchema, fieldErrors, imageError } from "@/validators/answers";

export type SubmitResult = { ok?: true; error?: string; fieldErrors?: Record<string, string> };

const TEN_MINUTES = 10 * 60 * 1000;

export async function submitResponse(surveyId: string, formData: FormData): Promise<SubmitResult> {
  // Honeypot: a hidden field people never see but bots fill in. Act normal, store nothing.
  if (formData.get("homepage")) return { ok: true };

  const ip = clientIp(await headers());
  if (!rateLimit(`survey-submit:${ip}`, 10, TEN_MINUTES)) {
    return { error: "Too many submissions from your connection. Please wait a few minutes." };
  }

  const survey = await prisma.survey.findFirst({
    where: { id: String(surveyId), isPublished: true, archivedAt: null },
    select: {
      title: true,
      cardMapping: true,
      versions: { orderBy: { version: "desc" }, take: 1, select: { id: true, fields: true } },
    },
  });
  const version = survey?.versions[0];
  if (!version) return { error: "This survey isn't accepting responses right now." };
  const fields = version.fields as FormField[];

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("answers")));
  } catch {
    return { error: "We couldn't read your answers. Please try again." };
  }

  const parsed = answersSchema(fields).safeParse(raw);
  const errors = parsed.success ? {} : fieldErrors(parsed.error);

  const imageField = fields.find((f) => f.type === "IMAGE");
  const upload = formData.get("image");
  const file = upload instanceof File && upload.size > 0 ? upload : null;
  const fileError = imageField && imageError(imageField, file);
  if (imageField && fileError) errors[imageField.key] = fileError;

  if (!parsed.success || Object.keys(errors).length > 0) {
    return { error: "Some answers need fixing.", fieldErrors: errors };
  }

  const answers = parsed.data;
  let imagePath: string | null = null;
  if (imageField && file) {
    const saved = await saveImage(file);
    if ("error" in saved) {
      return { error: saved.error, fieldErrors: { [imageField.key]: saved.error } };
    }
    imagePath = saved.key;
    answers[imageField.key] = { value: saved.key };
  }

  const title = responseTitle(fields, answers, (survey.cardMapping ?? {}) as CardMapping);
  let saved;
  try {
    saved = await prisma.$transaction(async (tx) => {
      const response = await tx.surveyResponse.create({
        data: { surveyId: String(surveyId), versionId: version.id, answers, imagePath },
      });
      const recipients = await notifyAdmins(tx, {
        type: "NEW_RESPONSE",
        message: `New response to "${survey.title}": ${title}`,
      });
      return { recipients, responseId: response.id };
    });
  } catch (error) {
    if (imagePath) await deleteImage(imagePath);
    throw error;
  }

  emailAdmins(saved.recipients, (to) =>
    sendNewResponse(to, { surveyTitle: survey.title, title, responseId: saved.responseId }),
  );
  return { ok: true };
}
