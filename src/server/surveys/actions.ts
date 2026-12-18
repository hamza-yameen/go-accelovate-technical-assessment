"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { mappingFromFields } from "@/lib/card-mapping";
import { toSnapshot } from "@/lib/survey-snapshot";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import type { SnapshotField } from "@/types/survey";
import { surveyDraftSchema } from "@/validators/survey";

type Result = { error?: string };

const NOT_FOUND = { error: "This survey no longer exists." };

const withFields = {
  fields: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } },
} as const;

type FieldData = Omit<SnapshotField, "order" | "options" | "validation"> & {
  validation: unknown;
  options: { label: string; value: string }[];
};

function createFieldData(field: FieldData, order: number) {
  return {
    key: field.key,
    label: field.label,
    helperText: field.helperText,
    placeholder: field.placeholder,
    type: field.type,
    required: field.required,
    allowOther: field.allowOther,
    allowNa: field.allowNa,
    validation: (field.validation ?? undefined) as Prisma.InputJsonValue | undefined,
    order,
    options: {
      create: field.options.map((o, i) => ({ label: o.label, value: o.value, order: i })),
    },
  };
}

function refresh() {
  revalidatePath("/admin/survey", "layout");
}

export async function saveSurvey(
  id: string | null,
  input: unknown,
): Promise<Result & { id?: string }> {
  await requireAdmin("manageSurveys");

  const parsed = surveyDraftSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { fields, ...details } = parsed.data;
  const data = { ...details, cardMapping: mappingFromFields(fields) };

  if (!id) {
    const survey = await prisma.survey.create({
      data: { ...data, fields: { create: fields.map(createFieldData) } },
    });
    refresh();
    return { id: survey.id };
  }

  const exists = await prisma.survey.count({ where: { id, archivedAt: null } });
  if (!exists) return NOT_FOUND;

  await prisma.$transaction([
    prisma.surveyField.deleteMany({ where: { surveyId: id } }),
    prisma.survey.update({
      where: { id },
      data: { ...data, fields: { create: fields.map(createFieldData) } },
    }),
  ]);
  refresh();
  return { id };
}

export async function publishSurvey(id: string): Promise<Result & { version?: number }> {
  await requireAdmin("manageSurveys");

  const survey = await prisma.survey.findFirst({
    where: { id, archivedAt: null },
    include: { ...withFields, versions: { orderBy: { version: "desc" }, take: 1 } },
  });
  if (!survey) return NOT_FOUND;

  if (!survey.fields.some((f) => f.type !== "SECTION_HEADING")) {
    return { error: "Add at least one question before publishing." };
  }

  const snapshot = toSnapshot(survey.fields);
  const version = (survey.versions[0]?.version ?? 0) + 1;

  await prisma.$transaction([
    prisma.surveyVersion.create({ data: { surveyId: id, version, fields: snapshot } }),
    prisma.survey.update({ where: { id }, data: { isPublished: true } }),
  ]);
  refresh();
  return { version };
}

export async function unpublishSurvey(id: string): Promise<Result> {
  await requireAdmin("manageSurveys");
  const { count } = await prisma.survey.updateMany({
    where: { id, archivedAt: null },
    data: { isPublished: false },
  });
  refresh();
  return count ? {} : NOT_FOUND;
}

export async function duplicateSurvey(id: string): Promise<Result> {
  await requireAdmin("manageSurveys");

  const source = await prisma.survey.findFirst({
    where: { id, archivedAt: null },
    include: withFields,
  });
  if (!source) return NOT_FOUND;

  await prisma.survey.create({
    data: {
      title: `${source.title} (copy)`,
      intro: source.intro,
      closingMessage: source.closingMessage,
      termsText: source.termsText,
      cardMapping: (source.cardMapping ?? undefined) as Prisma.InputJsonValue | undefined,
      fields: { create: source.fields.map(createFieldData) },
    },
  });
  refresh();
  return {};
}

export async function deleteSurvey(id: string): Promise<Result> {
  await requireAdmin("manageSurveys");
  const { count } = await prisma.survey.updateMany({
    where: { id, archivedAt: null },
    data: { archivedAt: new Date(), isPublished: false },
  });
  refresh();
  return count ? {} : NOT_FOUND;
}
