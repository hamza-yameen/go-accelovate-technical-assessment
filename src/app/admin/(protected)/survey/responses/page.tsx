import { InboxIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DataTable } from "@/components/common/data-table";
import { FilterBar } from "@/components/common/filter-bar";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { StatusBadge } from "@/components/responses/status-badge";
import { SurveyTabs } from "@/components/survey-builder/survey-tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Prisma } from "@/generated/prisma/client";
import { ResponseStatus } from "@/generated/prisma/enums";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { responseTitle } from "@/server/services/resource-display";
import type { Answers, CardMapping, FormField } from "@/types/survey";

export const metadata = { title: "Responses · Admin" };

const PAGE_SIZE = 10;

export default function ResponsesPage({ searchParams }: PageProps<"/admin/survey/responses">) {
  return (
    <div className="space-y-6">
      <SurveyTabs active="/admin/survey/responses" />
      <PageHeader
        title="Responses"
        description="Review what people submitted. Approving a response publishes it as a resource."
      />
      <Suspense fallback={<LoadingState />}>
        <Responses searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Responses({
  searchParams,
}: Pick<PageProps<"/admin/survey/responses">, "searchParams">) {
  await requireAdmin("reviewResponses");

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = Object.values(ResponseStatus).find((s) => s === params.status);
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const where: Prisma.SurveyResponseWhereInput = {};
  if (status) where.status = status;

  if (q) {
    const text = q.toLowerCase();
    const all = await prisma.surveyResponse.findMany({
      where,
      select: { id: true, answers: true },
    });
    const matches = all.filter((r) => JSON.stringify(r.answers).toLowerCase().includes(text));
    where.id = { in: matches.map((r) => r.id) };
  }

  const [total, responses] = await Promise.all([
    prisma.surveyResponse.count({ where }),
    prisma.surveyResponse.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        status: true,
        answers: true,
        createdAt: true,
        reviewedAt: true,
        survey: { select: { title: true, cardMapping: true } },
        version: { select: { fields: true } },
        reviewer: { select: { name: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-4">
      <FilterBar
        action="/admin/survey/responses"
        active={Boolean(q || status)}
        className="sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]"
      >
        <div className="space-y-2">
          <Label htmlFor="q">Search answers</Label>
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Name, city, phone…"
            className="bg-background"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <NativeSelect id="status" name="status" defaultValue={status ?? ""} className="w-full">
            <NativeSelectOption value="">All</NativeSelectOption>
            <NativeSelectOption value="PENDING">Pending</NativeSelectOption>
            <NativeSelectOption value="APPROVED">Approved</NativeSelectOption>
            <NativeSelectOption value="REJECTED">Rejected</NativeSelectOption>
          </NativeSelect>
        </div>
      </FilterBar>

      <DataTable
        caption="Survey responses"
        rows={responses}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={InboxIcon}
            title={q || status ? "No responses match" : "No responses yet"}
            description={
              q || status
                ? "Try a different search or status."
                : "Responses appear here when people submit a published survey."
            }
          />
        }
        columns={[
          {
            header: "Response",
            className: "min-w-48",
            cell: (r) => (
              <div>
                <Link
                  href={`/admin/survey/responses/${r.id}`}
                  className="inline-flex min-h-11 items-center font-medium hover:underline"
                >
                  {responseTitle(
                    r.version.fields as FormField[],
                    r.answers as Answers,
                    (r.survey.cardMapping ?? {}) as CardMapping,
                  )}
                </Link>
                <p className="text-xs text-muted-foreground">{r.survey.title}</p>
              </div>
            ),
          },
          { header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
          { header: "Submitted", cell: (r) => r.createdAt.toLocaleDateString() },
          {
            header: "Reviewed",
            cell: (r) =>
              r.reviewedAt ? (
                <span className="text-sm">
                  {r.reviewer?.name ?? "Deleted admin"}
                  <span className="block text-xs text-muted-foreground">
                    {r.reviewedAt.toLocaleDateString()}
                  </span>
                </span>
              ) : (
                <span className="text-muted-foreground">Not yet</span>
              ),
          },
        ]}
      />

      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        pathname="/admin/survey/responses"
        searchParams={params}
      />
    </div>
  );
}
