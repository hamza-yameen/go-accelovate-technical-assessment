import { BarChart3Icon } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { CategoryChart } from "@/components/dashboard/category-chart";
import { DashboardFilters } from "@/components/dashboard/dashboard-filters";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryUsage } from "@/server/analytics/category-usage";
import { countSessions } from "@/server/analytics/posthog";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { dateRange, parseFilters, type DateRange } from "@/validators/dashboard";

export const metadata = { title: "Dashboard · Admin" };

export default function DashboardPage({ searchParams }: PageProps<"/admin/dashboard">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Sessions, resources and how often each category is used."
      />
      <Suspense fallback={<LoadingState />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/admin/dashboard">, "searchParams">) {
  await requireAdmin("viewDashboard");
  await connection();
  const filters = parseFilters(await searchParams);
  const range = dateRange(filters);
  const thisYear = new Date().getUTCFullYear();
  const years = Array.from({ length: 5 }, (_, i) => thisYear - i);

  const [resources, activeResources, pending, admins, usage] = await Promise.all([
    prisma.resource.count(),
    prisma.resource.count({ where: { isActive: true } }),
    prisma.surveyResponse.count({ where: { status: "PENDING" } }),
    prisma.admin.count(),
    categoryUsage(range),
  ]);
  const used = usage.filter((u) => u.count > 0);

  return (
    <div className="space-y-6">
      <DashboardFilters filters={filters} years={years} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Suspense
          fallback={<StatCard label="Website sessions" value={<Skeleton className="h-8 w-16" />} />}
        >
          <SessionsCard range={range} />
        </Suspense>
        <StatCard label="Total resources" value={resources} note={`${activeResources} active`} />
        <StatCard label="Pending responses" value={pending} note="Waiting for review" />
        <StatCard label="Total admins" value={admins} />
      </div>

      <section aria-labelledby="usage-title" className="space-y-4 rounded-xl border p-4 sm:p-6">
        <div>
          <h2 id="usage-title" className="font-semibold">
            Category usage
          </h2>
          <p className="text-sm text-muted-foreground">
            Times a category was picked in the directory filter · {range.label}
          </p>
        </div>
        {used.length === 0 ? (
          <EmptyState
            icon={BarChart3Icon}
            title="No category use in this period"
            description="Pick a different date, or check back once visitors filter by category."
          />
        ) : (
          <>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-lg bg-muted/50 p-3">
                <dt className="text-muted-foreground">Most used</dt>
                <dd className="font-medium">
                  {usage[0].category} ({usage[0].count})
                </dd>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <dt className="text-muted-foreground">Least used</dt>
                <dd className="font-medium">
                  {usage.at(-1)!.category} ({usage.at(-1)!.count})
                </dd>
              </div>
            </dl>
            <CategoryChart data={usage} />
            <details className="text-sm">
              <summary className="min-h-11 cursor-pointer content-center text-muted-foreground">
                Show as a table
              </summary>
              <table className="mt-2 w-full">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 font-medium">Category</th>
                    <th className="py-2 text-right font-medium">Uses</th>
                  </tr>
                </thead>
                <tbody>
                  {usage.map((u) => (
                    <tr key={u.category} className="border-b last:border-0">
                      <td className="py-2">{u.category}</td>
                      <td className="py-2 text-right tabular-nums">{u.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </section>
    </div>
  );
}

async function SessionsCard({ range }: { range: DateRange }) {
  const sessions = await countSessions(range);
  return sessions === null ? (
    <StatCard label="Website sessions" value="—" note="PostHog is unavailable right now" />
  ) : (
    <StatCard label="Website sessions" value={sessions} note={`From PostHog · ${range.label}`} />
  );
}

function StatCard({
  label,
  value,
  note,
}: {
  label: string;
  value: React.ReactNode;
  note?: string;
}) {
  return (
    <div className="rounded-xl border p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-1 text-2xl font-semibold tabular-nums">
        {typeof value === "number" ? value.toLocaleString("en-US") : value}
      </div>
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
