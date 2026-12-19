import { AuditAction } from "@/generated/prisma/enums";

// How each action reads on the Logs page, grouped for the filter.
export const AUDIT_GROUPS: { label: string; actions: Record<string, string> }[] = [
  {
    label: "Sign-in",
    actions: { [AuditAction.SIGNED_IN]: "Signed in", [AuditAction.SIGNED_OUT]: "Signed out" },
  },
  {
    label: "Admins",
    actions: {
      [AuditAction.ADMIN_INVITED]: "Invited admin",
      [AuditAction.INVITATION_ACCEPTED]: "Accepted invitation",
      [AuditAction.ADMIN_UPDATED]: "Updated admin",
      [AuditAction.ADMIN_DELETED]: "Deleted admin",
    },
  },
  {
    label: "Surveys",
    actions: {
      [AuditAction.SURVEY_CREATED]: "Created survey",
      [AuditAction.SURVEY_UPDATED]: "Edited survey",
      [AuditAction.SURVEY_PUBLISHED]: "Published survey",
      [AuditAction.SURVEY_UNPUBLISHED]: "Unpublished survey",
      [AuditAction.SURVEY_DUPLICATED]: "Duplicated survey",
      [AuditAction.SURVEY_DELETED]: "Deleted survey",
    },
  },
  {
    label: "Responses",
    actions: {
      [AuditAction.RESPONSE_APPROVED]: "Approved response",
      [AuditAction.RESPONSE_REJECTED]: "Rejected response",
    },
  },
  {
    label: "Resources",
    actions: {
      [AuditAction.RESOURCE_UPDATED]: "Edited resource",
      [AuditAction.RESOURCE_ACTIVATED]: "Activated resource",
      [AuditAction.RESOURCE_INACTIVATED]: "Inactivated resource",
      [AuditAction.RESOURCE_DELETED]: "Deleted resource",
    },
  },
];

export const AUDIT_LABELS: Record<AuditAction, string> = Object.assign(
  {} as Record<AuditAction, string>,
  ...AUDIT_GROUPS.map((g) => g.actions),
);
