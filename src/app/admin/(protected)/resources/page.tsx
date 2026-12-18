import { MapPinIcon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "Resources · Admin" };

export default async function ResourcesPage() {
  await requireAdmin("manageResources");
  return (
    <div className="space-y-6">
      <PageHeader title="Resources" description="Live resources shown on the public directory." />
      <EmptyState
        icon={MapPinIcon}
        title="Resource list coming soon"
        description="You'll search, edit and activate resources here."
      />
    </div>
  );
}
