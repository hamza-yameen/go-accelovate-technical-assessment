"use server";

import { headers } from "next/headers";
import { prisma } from "@/server/db/prisma-client";
import { sendNewResponse } from "@/server/email/emails";
import { emailAdmins, notifyAdmins } from "@/server/notifications/notify";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import { uploadedImageError } from "@/server/storage/uploads";
import { responseTitle } from "@/server/services/resource-display";
import type { CardMapping, FormField } from "@/types/survey";
import { answersSchema, fieldErrors } from "@/validators/answers";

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
  if (!parsed.success) {
    return { error: "Some answers need fixing.", fieldErrors: fieldErrors(parsed.error) };
  }
  const answers = parsed.data;

  // The image was uploaded already (see /api/uploads); the answer holds its name.
  const imageField = fields.find((f) => f.type === "IMAGE");
  const imageKey = imageField ? answers[imageField.key]?.value : undefined;
  const imagePath = typeof imageKey === "string" ? imageKey : null;
  if (imageField && imagePath) {
    const imageError = await uploadedImageError(imagePath);
    if (imageError) {
      return { error: imageError, fieldErrors: { [imageField.key]: imageError } };
    }
  }

  const title = responseTitle(fields, answers, (survey.cardMapping ?? {}) as CardMapping);
  const saved = await prisma.$transaction(async (tx) => {
    const response = await tx.surveyResponse.create({
      data: { surveyId: String(surveyId), versionId: version.id, answers, imagePath },
    });
    const recipients = await notifyAdmins(tx, {
      type: "NEW_RESPONSE",
      message: `New response to "${survey.title}": ${title}`,
    });
    return { recipients, responseId: response.id };
  });

  emailAdmins(saved.recipients, (to) =>
    sendNewResponse(to, { surveyTitle: survey.title, title, responseId: saved.responseId }),
  );
  return { ok: true };
}
