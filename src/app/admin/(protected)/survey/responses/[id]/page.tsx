import { ArrowLeftIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/loading-state";
import { ReviewPanel } from "@/components/responses/review-panel";
import { StatusBadge } from "@/components/responses/status-badge";
import { responseName } from "@/lib/card-mapping";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { answerLabels } from "@/server/services/resource-display";
import type { Answers, CardMapping, FormField } from "@/types/survey";

export const metadata = { title: "Response · Admin" };

export default function ResponseDetailPage({ params }: PageProps<"/admin/survey/responses/[id]">) {
  return (
    <Suspense fallback={<LoadingState />}>
      <ResponseDetail params={params} />
    </Suspense>
  );
}

async function ResponseDetail({
  params,
}: Pick<PageProps<"/admin/survey/responses/[id]">, "params">) {
  await requireAdmin("reviewResponses");
  const { id } = await params;

  const response = await prisma.surveyResponse.findUnique({
    where: { id },
    include: {
      version: { select: { version: true, fields: true } },
      survey: { select: { title: true, cardMapping: true } },
      reviewer: { select: { name: true } },
      resource: { select: { id: true, latitude: true } },
    },
  });
  if (!response) notFound();

  // Rendered from the version this person answered, so later edits to the survey can't
  // relabel or hide their answers.
  const fields = response.version.fields as FormField[];
  const answers = response.answers as Answers;

  const sections: { title: string | null; fields: FormField[] }[] = [];
  for (const field of fields) {
    if (field.type === "SECTION_HEADING") sections.push({ title: field.label, fields: [] });
    else {
      if (sections.length === 0) sections.push({ title: null, fields: [] });
      sections[sections.length - 1].fields.push(field);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/admin/survey/responses"
          className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:underline md:min-h-0"
        >
          <ArrowLeftIcon className="size-4" aria-hidden /> All responses
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          {responseName(answers, (response.survey.cardMapping ?? {}) as CardMapping)}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <StatusBadge status={response.status} />
          <span>
            {response.survey.title}, version {response.version.version}
          </span>
          <span>· Submitted {response.createdAt.toLocaleString()}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          {sections.map((section, i) => (
            <section key={i} className="rounded-xl border">
              {section.title && (
                <h2 className="border-b bg-muted/40 px-4 py-3 font-semibold">{section.title}</h2>
              )}
              <dl className="divide-y">
                {section.fields.map((field) => (
                  <div
                    key={field.key}
                    className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4"
                  >
                    <dt className="text-sm text-muted-foreground">{field.label}</dt>
                    <dd className="min-w-0 text-sm break-words whitespace-pre-line">
                      <AnswerValue field={field} answers={answers} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <ReviewPanel
            id={response.id}
            status={response.status}
            reviewerName={response.reviewer?.name ?? null}
            reviewedAt={response.reviewedAt?.toLocaleString() ?? null}
            note={response.reviewNote}
            hasLocation={response.resource ? response.resource.latitude !== null : null}
          />
        </aside>
      </div>
    </div>
  );
}

function AnswerValue({ field, answers }: { field: FormField; answers: Answers }) {
  const answer = answers[field.key];

  if (field.type === "IMAGE" && typeof answer?.value === "string") {
    return (
      <Image
        src={`/api/files/${answer.value}`}
        alt={`Uploaded image for ${field.label}`}
        width={240}
        height={160}
        unoptimized
        className="h-auto max-w-full rounded-lg border"
      />
    );
  }

  const text = answerLabels(field, answer).join(", ");
  return text ? text : <span className="text-muted-foreground">No answer</span>;
}
