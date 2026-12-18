import { MapPinIcon } from "lucide-react";
import { Suspense } from "react";
import { DataTable } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import type { DisplayData } from "@/types/survey";

export const metadata = { title: "Resources · Admin" };

const PAGE_SIZE = 10;

export default function ResourcesPage({ searchParams }: PageProps<"/admin/resources">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Resources"
        description="Live resources shown on the public directory. Each one comes from an approved response."
      />
      <Suspense fallback={<LoadingState />}>
        <Resources searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

// shortcut: list only. Search, category filter, edit, delete and activate come with the
// Resources step.
async function Resources({ searchParams }: Pick<PageProps<"/admin/resources">, "searchParams">) {
  await requireAdmin("manageResources");

  const params = await searchParams;
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  const [total, resources] = await Promise.all([
    prisma.resource.count(),
    prisma.resource.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        isActive: true,
        latitude: true,
        displayData: true,
        createdAt: true,
      },
    }),
  ]);

  return (
    <div className="space-y-4">
      <DataTable
        caption="Resources"
        rows={resources}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={MapPinIcon}
            title="No resources yet"
            description="Approve a survey response and it appears here."
          />
        }
        columns={[
          {
            header: "Name",
            className: "min-w-48",
            cell: (r) => {
              const data = r.displayData as DisplayData;
              return (
                <div className="space-y-1">
                  <p className="font-medium">{r.name}</p>
                  <div className="flex flex-wrap gap-1">
                    {data.categories.map((c) => (
                      <Badge key={c} variant="secondary">
                        {c}
                      </Badge>
                    ))}
                  </div>
                </div>
              );
            },
          },
          {
            header: "Address",
            className: "min-w-48",
            cell: (r) => (r.displayData as DisplayData).address ?? "—",
          },
          {
            header: "Location",
            cell: (r) =>
              r.latitude !== null ? (
                <span className="text-sm">On the map</span>
              ) : (
                <Badge variant="outline">No distance</Badge>
              ),
          },
          {
            header: "Status",
            cell: (r) =>
              r.isActive ? <Badge>Active</Badge> : <Badge variant="outline">Inactive</Badge>,
          },
          { header: "Added", cell: (r) => r.createdAt.toLocaleDateString() },
        ]}
      />
      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        pathname="/admin/resources"
        searchParams={params}
      />
    </div>
  );
}
