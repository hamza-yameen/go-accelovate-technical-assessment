import { ArrowRightIcon, ClipboardListIcon, ListChecksIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { prisma } from "@/server/db/prisma-client";
import type { FormField } from "@/types/survey";

export const metadata = { title: "Surveys · Resource Directory" };

export default function SurveysPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-[clamp(1rem,4vw,2rem)] py-[clamp(1.5rem,4vw,2.5rem)]">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-[clamp(1.625rem,1.2rem+1.8vw,2.5rem)] font-semibold tracking-tight text-balance">
          Surveys
        </h1>
        <p className="text-muted-foreground">
          Run a practice or service? Fill in a survey to be listed in the directory. Our team
          reviews every submission before it appears.
        </p>
      </div>
      <Suspense fallback={<SurveysSkeleton />}>
        <SurveyList />
      </Suspense>
    </main>
  );
}

// Only published surveys, and only what their published version contains,
// so a draft the admin is still editing never shows here.
async function SurveyList() {
  const surveys = await prisma.survey.findMany({
    where: { isPublished: true, archivedAt: null, versions: { some: {} } },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      intro: true,
      versions: { orderBy: { version: "desc" }, take: 1, select: { fields: true } },
    },
  });

  if (surveys.length === 0) {
    return (
      <EmptyState
        icon={ClipboardListIcon}
        title="No surveys are open right now"
        description="Please check back later."
      />
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {surveys.map((survey) => {
        const fields = (survey.versions[0]?.fields ?? []) as FormField[];
        // Count real questions, not section headings or the terms tick.
        const questions = fields.filter(
          (f) => f.type !== "SECTION_HEADING" && f.type !== "TERMS",
        ).length;
        // Just the first paragraph of the intro, as a short summary.
        const summary = survey.intro?.split("\n\n")[0];

        return (
          <li key={survey.id} className="flex">
            <article className="flex w-full flex-col gap-4 rounded-xl border bg-card p-5">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ClipboardListIcon className="size-5" aria-hidden />
              </div>
              <div className="flex-1 space-y-2">
                <h2 className="text-lg leading-snug font-semibold text-balance">{survey.title}</h2>
                {summary && <p className="line-clamp-3 text-sm text-muted-foreground">{summary}</p>}
              </div>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <ListChecksIcon className="size-4" aria-hidden />
                {questions} {questions === 1 ? "question" : "questions"}
              </p>
              <Link
                href={`/survey/${survey.id}`}
                className={buttonVariants({ className: "min-h-11 w-full sm:w-auto sm:self-start" })}
              >
                Start survey
                <ArrowRightIcon aria-hidden />
                <span className="sr-only">: {survey.title}</span>
              </Link>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

function SurveysSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status">
      <span className="sr-only">Loading surveys…</span>
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-64 rounded-xl" />
      ))}
    </div>
  );
}
