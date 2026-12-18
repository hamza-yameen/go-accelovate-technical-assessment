import { BarChart3Icon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "Dashboard · Admin" };

export default async function DashboardPage() {
  await requireAdmin("viewDashboard");
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Sessions, resources and how often each category is used."
      />
      <EmptyState
        icon={BarChart3Icon}
        title="No analytics yet"
        description="Charts and summary cards will appear here."
      />
    </div>
  );
}
