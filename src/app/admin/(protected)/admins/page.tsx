import { Suspense } from "react";
import { UsersIcon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "Admins · Admin" };

export default function AdminsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Admins />
    </Suspense>
  );
}

async function Admins() {
  await requireAdmin("manageAdmins");
  return (
    <div className="space-y-6">
      <PageHeader title="Admins" description="Invite, edit and remove admins." />
      <EmptyState
        icon={UsersIcon}
        title="Admin management coming soon"
        description="You'll invite new admins by email here."
      />
    </div>
  );
}
