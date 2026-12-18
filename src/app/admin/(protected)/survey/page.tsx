import { ClipboardListIcon } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "Survey · Admin" };

export default async function SurveyPage() {
  await requireAdmin("manageSurveys");
  return (
    <div className="space-y-6">
      <PageHeader title="Survey" description="Build the public survey and review its responses." />
      <EmptyState
        icon={ClipboardListIcon}
        title="Survey builder coming soon"
        description="You'll edit fields and approve responses here."
      />
    </div>
  );
}
