import { Badge } from "@/components/ui/badge";
import { ResponseStatus } from "@/generated/prisma/enums";

const STYLES = {
  [ResponseStatus.PENDING]: { label: "Pending", variant: "secondary" },
  [ResponseStatus.APPROVED]: { label: "Approved", variant: "default" },
  [ResponseStatus.REJECTED]: { label: "Rejected", variant: "destructive" },
} as const;

export function StatusBadge({ status }: { status: ResponseStatus }) {
  return <Badge variant={STYLES[status].variant}>{STYLES[status].label}</Badge>;
}
