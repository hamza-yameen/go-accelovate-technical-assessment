import { ClipboardXIcon } from "lucide-react";
import { Suspense } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { SurveyForm, type FormField } from "@/components/survey-form/survey-form";
import { prisma } from "@/server/db/prisma-client";

export const metadata = { title: "Survey" };

export default function PublicSurveyPage({ params }: PageProps<"/survey/[id]">) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense fallback={<LoadingState label="Loading survey…" />}>
        <PublishedSurvey params={params} />
      </Suspense>
    </main>
  );
}

// Shows the latest published version, never the draft fields the admin is still editing.
async function PublishedSurvey({ params }: Pick<PageProps<"/survey/[id]">, "params">) {
  const { id } = await params;
  const survey = await prisma.survey.findFirst({
    where: { id, isPublished: true, archivedAt: null },
    select: {
      title: true,
      intro: true,
      termsText: true,
      closingMessage: true,
      versions: { orderBy: { version: "desc" }, take: 1, select: { fields: true } },
    },
  });
  const version = survey?.versions[0];

  if (!survey || !version) {
    return (
      <EmptyState
        icon={ClipboardXIcon}
        title="This survey isn't available"
        description="It may have been closed, or the link may be wrong. Check the link you were given, or ask the person who sent it."
      />
    );
  }

  return (
    <SurveyForm
      surveyId={id}
      title={survey.title}
      intro={survey.intro}
      termsText={survey.termsText}
      closingMessage={survey.closingMessage}
      fields={version.fields as FormField[]}
    />
  );
}
