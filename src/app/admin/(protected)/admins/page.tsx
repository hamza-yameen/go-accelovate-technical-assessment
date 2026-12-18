import { Suspense } from "react";
import { AdminRowActions } from "@/components/admins/admin-row-actions";
import { InviteForm } from "@/components/admins/invite-form";
import { DataTable } from "@/components/common/data-table";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/config/roles";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";

export const metadata = { title: "Admins · Admin" };

export default function AdminsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Admins" description="Invite, edit and remove admins." />
      <Suspense fallback={<LoadingState />}>
        <Admins />
      </Suspense>
    </div>
  );
}

async function Admins() {
  const me = await requireAdmin("manageAdmins");
  const admins = await prisma.admin.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
  });

  return (
    <div className="space-y-6">
      <InviteForm />
      <DataTable
        caption="Admins"
        rows={admins}
        getRowKey={(a) => a.id}
        columns={[
          {
            header: "Name",
            className: "min-w-40",
            cell: (a) => (
              <span className="font-medium">
                {a.name}
                {a.id === me.id && <span className="ml-2 text-muted-foreground">(you)</span>}
              </span>
            ),
          },
          { header: "Email", cell: (a) => a.email },
          { header: "Role", cell: (a) => ROLE_LABELS[a.role] },
          {
            header: "Status",
            cell: (a) =>
              a.status === "ACTIVE" ? (
                <Badge>Active</Badge>
              ) : (
                <Badge variant="outline">Disabled</Badge>
              ),
          },
          {
            header: "Joined",
            cell: (a) => (
              <time dateTime={a.createdAt.toISOString()}>
                {a.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" })}
              </time>
            ),
          },
          {
            header: "Actions",
            className: "text-right",
            cell: (a) => (
              <AdminRowActions
                id={a.id}
                name={a.name}
                canDelete={a.id !== me.id && a.role !== "SUPER_ADMIN"}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
