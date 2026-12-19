import { MapPinIcon } from "lucide-react";
import { Suspense } from "react";
import { DataTable } from "@/components/common/data-table";
import { FilterBar } from "@/components/common/filter-bar";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { ResourceRowActions } from "@/components/resources/resource-row-actions";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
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
        description="Everything in the public directory. Each resource comes from an approved survey response."
      />
      <Suspense fallback={<LoadingState />}>
        <Resources searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Resources({ searchParams }: Pick<PageProps<"/admin/resources">, "searchParams">) {
  await requireAdmin("manageResources");

  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const category = typeof params.category === "string" ? params.category : "";
  const status = params.status === "active" || params.status === "inactive" ? params.status : "";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const where = {
    ...(q && { searchText: { contains: q.toLowerCase() } }),
    ...(category && { categories: { some: { categoryId: category } } }),
    ...(status && { isActive: status === "active" }),
  };
  const [total, resources, categories] = await Promise.all([
    prisma.resource.count({ where }),
    prisma.resource.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, name: true, isActive: true, latitude: true, displayData: true },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const filtered = Boolean(q || category || status);

  return (
    <div className="space-y-4">
      <FilterBar
        action="/admin/resources"
        active={filtered}
        className="sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <div className="space-y-2 sm:col-span-2 lg:col-span-1">
          <Label htmlFor="q">Search</Label>
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Name, category or address"
            className="bg-background"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <NativeSelect id="category" name="category" defaultValue={category} className="w-full">
            <NativeSelectOption value="">All categories</NativeSelectOption>
            {categories.map((c) => (
              <NativeSelectOption key={c.id} value={c.id}>
                {c.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <NativeSelect id="status" name="status" defaultValue={status} className="w-full">
            <NativeSelectOption value="">All</NativeSelectOption>
            <NativeSelectOption value="active">Active</NativeSelectOption>
            <NativeSelectOption value="inactive">Inactive</NativeSelectOption>
          </NativeSelect>
        </div>
      </FilterBar>

      <DataTable
        caption="Resources"
        rows={resources}
        getRowKey={(r) => r.id}
        empty={
          <EmptyState
            icon={MapPinIcon}
            title={filtered ? "No resources match" : "No resources yet"}
            description={
              filtered
                ? "Try a different search, category or status."
                : "Approve a survey response and it appears here."
            }
          />
        }
        columns={[
          {
            header: "Name",
            className: "min-w-48",
            cell: (r) => (
              <div className="space-y-1">
                <p className="font-medium">{r.name}</p>
                <div className="flex flex-wrap gap-1">
                  {(r.displayData as DisplayData).categories.map((c) => (
                    <Badge key={c} variant="secondary">
                      {c}
                    </Badge>
                  ))}
                </div>
              </div>
            ),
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
          {
            header: "Actions",
            className: "text-right",
            cell: (r) => <ResourceRowActions id={r.id} name={r.name} isActive={r.isActive} />,
          },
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
