import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditAdminForm } from "@/components/admins/edit-admin-form";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";

export const metadata = { title: "Edit admin · Admin" };

export default function EditAdminPage({ params }: PageProps<"/admin/admins/[id]">) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/admins"
        className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        All admins
      </Link>
      <Suspense fallback={<LoadingState />}>
        <EditAdmin params={params} />
      </Suspense>
    </div>
  );
}

async function EditAdmin({ params }: Pick<PageProps<"/admin/admins/[id]">, "params">) {
  const me = await requireAdmin("manageAdmins");
  const { id } = await params;
  const admin = await prisma.admin.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
  });
  if (!admin) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit admin"
        description="Change their name, role and whether they can sign in."
      />
      <EditAdminForm
        isSelf={admin.id === me.id}
        admin={{
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          status: admin.status,
          joined: admin.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" }),
        }}
      />
    </div>
  );
}
