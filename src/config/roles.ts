import { AdminRole, AdminStatus } from "@/generated/prisma/enums";

export type Permission =
  | "viewDashboard"
  | "manageSurveys"
  | "reviewResponses"
  | "manageResources"
  | "manageAdmins"
  | "viewAuditLog";

// Which roles have each permission. Code checks permissions, not role names.
const PERMISSIONS: Record<Permission, AdminRole[]> = {
  viewDashboard: ["SUPER_ADMIN", "ADMIN"],
  manageSurveys: ["SUPER_ADMIN", "ADMIN"],
  reviewResponses: ["SUPER_ADMIN", "ADMIN"],
  manageResources: ["SUPER_ADMIN", "ADMIN"],
  manageAdmins: ["SUPER_ADMIN"],
  viewAuditLog: ["SUPER_ADMIN"],
};

export function hasPermission(role: AdminRole, permission: Permission) {
  return PERMISSIONS[permission].includes(role);
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  [AdminRole.SUPER_ADMIN]: "Super admin",
  [AdminRole.ADMIN]: "Admin",
};

export const STATUS_LABELS: Record<AdminStatus, string> = {
  [AdminStatus.ACTIVE]: "Active",
  [AdminStatus.DISABLED]: "Disabled",
};
