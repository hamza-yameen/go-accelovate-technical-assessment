import { Suspense } from "react";
import { ClipboardListIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { DataTable } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { SurveyRowActions } from "@/components/survey-builder/survey-row-actions";
import { SurveyTabs } from "@/components/survey-builder/survey-tabs";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";

export const metadata = { title: "Surveys · Admin" };

export default function SurveyListPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SurveyList />
    </Suspense>
  );
}

async function SurveyList() {
  await requireAdmin("manageSurveys");

  const surveys = await prisma.survey.findMany({
    where: { archivedAt: null },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      isPublished: true,
      updatedAt: true,
      _count: { select: { fields: true, responses: true } },
      versions: { orderBy: { version: "desc" }, take: 1, select: { version: true } },
    },
  });

  return (
    <div className="space-y-6">
      <SurveyTabs active="/admin/survey" />
      <PageHeader
        title="Surveys"
        description="Build the public survey. Publishing saves a frozen version that the public form shows."
        actions={
          <Link href="/admin/survey/new" className={buttonVariants({ className: "min-h-11" })}>
            <PlusIcon aria-hidden /> New survey
          </Link>
        }
      />
      <DataTable
        caption="Surveys"
        rows={surveys}
        getRowKey={(s) => s.id}
        empty={
          <EmptyState
            icon={ClipboardListIcon}
            title="No surveys yet"
            description="Create one to start adding fields."
          />
        }
        columns={[
          {
            header: "Title",
            className: "min-w-48",
            cell: (s) => (
              <div>
                <Link
                  href={`/admin/survey/${s.id}`}
                  className="inline-flex min-h-11 items-center font-medium hover:underline"
                >
                  {s.title}
                </Link>
                {s.isPublished && (
                  <Link
                    href={`/survey/${s.id}`}
                    target="_blank"
                    className="flex min-h-11 items-center text-xs text-muted-foreground hover:underline"
                  >
                    Open public form
                  </Link>
                )}
              </div>
            ),
          },
          {
            header: "Status",
            cell: (s) =>
              s.isPublished ? (
                <Badge>Published v{s.versions[0]?.version}</Badge>
              ) : (
                <Badge variant="outline">Not published</Badge>
              ),
          },
          { header: "Fields", cell: (s) => s._count.fields },
          { header: "Responses", cell: (s) => s._count.responses },
          { header: "Updated", cell: (s) => s.updatedAt.toLocaleDateString() },
          {
            header: "Actions",
            className: "text-right",
            cell: (s) => <SurveyRowActions id={s.id} isPublished={s.isPublished} />,
          },
        ]}
      />
    </div>
  );
}
