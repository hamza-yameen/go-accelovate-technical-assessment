import { UsersIcon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "Admins · Admin" };

export default async function AdminsPage() {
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
