import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/loading-state";
import { SurveyEditor, type Draft } from "@/components/survey-builder/survey-editor";
import { roleForField } from "@/lib/card-mapping";
import { sameJson, toSnapshot } from "@/lib/survey-snapshot";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import type { CardMapping, FieldRules } from "@/types/survey";

export const metadata = { title: "Edit survey · Admin" };

export default function SurveyEditorPage({ params }: PageProps<"/admin/survey/[id]">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/survey/[id]">, "params">) {
  await requireAdmin("manageSurveys");
  const { id } = await params;

  const survey = await prisma.survey.findFirst({
    where: { id, archivedAt: null },
    include: {
      fields: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } },
      versions: { orderBy: { version: "desc" }, take: 1, select: { version: true, fields: true } },
    },
  });
  if (!survey) notFound();

  const mapping = (survey.cardMapping ?? {}) as CardMapping;
  const draft: Draft = {
    title: survey.title,
    intro: survey.intro ?? "",
    closingMessage: survey.closingMessage ?? "",
    termsText: survey.termsText ?? "",
    fields: survey.fields.map((f) => ({
      uid: f.key,
      saved: true,
      key: f.key,
      label: f.label,
      helperText: f.helperText ?? "",
      placeholder: f.placeholder ?? "",
      type: f.type,
      required: f.required,
      allowOther: f.allowOther,
      allowNa: f.allowNa,
      validation: (f.validation ?? {}) as FieldRules,
      options: f.options.map((o) => ({ label: o.label, value: o.value, saved: true })),
      displayRole: roleForField(mapping, f.key),
    })),
  };

  const live = survey.versions[0];
  // Saved fields that differ from the live version still need publishing.
  const hasUnpublishedChanges =
    survey.isPublished && live !== undefined && !sameJson(toSnapshot(survey.fields), live.fields);

  return (
    <SurveyEditor
      id={survey.id}
      initialDraft={draft}
      isPublished={survey.isPublished}
      version={live?.version ?? null}
      hasUnpublishedChanges={hasUnpublishedChanges}
    />
  );
}
