import { ScrollTextIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DataTable } from "@/components/common/data-table";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { AUDIT_GROUPS, AUDIT_LABELS } from "@/config/audit";
import type { Prisma } from "@/generated/prisma/client";
import { AuditAction } from "@/generated/prisma/enums";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";

export const metadata = { title: "Logs · Admin" };

const PAGE_SIZE = 20;

export default function LogsPage({ searchParams }: PageProps<"/admin/logs">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Logs"
        description="Every admin action: sign-ins, survey and resource changes, reviews and admin management."
      />
      <Suspense fallback={<LoadingState />}>
        <Logs searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Logs({ searchParams }: Pick<PageProps<"/admin/logs">, "searchParams">) {
  await requireAdmin("viewAuditLog");

  const params = await searchParams;
  const action = Object.values(AuditAction).find((a) => a === params.action);
  const adminId = typeof params.admin === "string" ? params.admin : "";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const where: Prisma.AuditLogWhereInput = {};
  if (action) where.action = action;
  if (adminId) where.adminId = adminId;

  const [total, logs, admins] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], // newest first; id keeps ties in order
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.admin.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const filtered = Boolean(action || adminId);

  return (
    <div className="space-y-4">
      <form className="grid gap-3 rounded-xl border bg-muted/30 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:p-4">
        <div className="space-y-2">
          <Label htmlFor="action">Action</Label>
          <NativeSelect id="action" name="action" defaultValue={action ?? ""} className="w-full">
            <NativeSelectOption value="">All actions</NativeSelectOption>
            {AUDIT_GROUPS.map((group) => (
              <NativeSelectOptGroup key={group.label} label={group.label}>
                {Object.entries(group.actions).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelectOptGroup>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="admin">Admin</Label>
          <NativeSelect id="admin" name="admin" defaultValue={adminId} className="w-full">
            <NativeSelectOption value="">Anyone</NativeSelectOption>
            {admins.map((a) => (
              <NativeSelectOption key={a.id} value={a.id}>
                {a.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" className="min-h-11 flex-1">
            Apply
          </Button>
          {filtered && (
            <Link
              href="/admin/logs"
              className={buttonVariants({ variant: "outline", className: "min-h-11 flex-1" })}
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      <DataTable
        caption="Admin activity log"
        rows={logs}
        getRowKey={(log) => log.id}
        empty={
          <EmptyState
            icon={ScrollTextIcon}
            title={filtered ? "No log entries match" : "No activity yet"}
            description={
              filtered
                ? "Try a different action or admin."
                : "Admin actions appear here as they happen."
            }
          />
        }
        columns={[
          {
            header: "When",
            className: "whitespace-nowrap",
            cell: (log) => (
              <time dateTime={log.createdAt.toISOString()} className="text-sm">
                {log.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
              </time>
            ),
          },
          {
            header: "Admin",
            className: "min-w-40",
            cell: (log) => (
              <span className="text-sm">
                {log.adminName}
                {!log.adminId && <span className="text-muted-foreground"> (deleted)</span>}
                <span className="block text-xs text-muted-foreground">{log.adminEmail}</span>
              </span>
            ),
          },
          {
            header: "Action",
            cell: (log) => <Badge variant="secondary">{AUDIT_LABELS[log.action]}</Badge>,
          },
          {
            header: "Details",
            className: "min-w-64",
            cell: (log) => <span className="text-sm">{log.summary}</span>,
          },
        ]}
      />

      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        pathname="/admin/logs"
        searchParams={params}
      />
    </div>
  );
}
