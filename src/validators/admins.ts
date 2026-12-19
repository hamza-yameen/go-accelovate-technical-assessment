import { z } from "zod";
import { AdminRole, AdminStatus } from "@/generated/prisma/enums";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
const name = z.string().trim().min(1, "Enter a name.").max(100, "Use 100 characters or fewer.");

export const inviteSchema = z.object({ email, role: z.enum(AdminRole) });

export const updateAdminSchema = z.object({
  name,
  role: z.enum(AdminRole),
  status: z.enum(AdminStatus),
});

export const acceptInviteSchema = z
  .object({
    name,
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(200, "Use 200 characters or fewer."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The passwords don't match.",
    path: ["confirmPassword"],
  });

// Server-side rules for editing and deleting admins. Returns why a change isn't allowed.
// Super admins always stay: they can't be disabled, demoted or deleted. And nobody can
// disable or delete their own account.
export function blockedChange(
  target: { id: string; role: AdminRole },
  currentAdminId: string,
  change: { role: AdminRole; status: AdminStatus } | "delete",
) {
  const isSelf = target.id === currentAdminId;
  const isSuperAdmin = target.role === "SUPER_ADMIN";

  if (change === "delete") {
    if (isSelf) return "You can't delete your own account.";
    if (isSuperAdmin) return "Super admins can't be deleted.";
    return null;
  }
  if (isSelf && change.status === "DISABLED") return "You can't disable your own account.";
  if (isSuperAdmin && change.status === "DISABLED") return "Super admins can't be disabled.";
  if (isSuperAdmin && change.role !== "SUPER_ADMIN")
    return "Super admins can't be changed to Admin.";
  return null;
}

// How long an invitation link works, from INVITE_EXPIRY_HOURS (1 hour to 30 days, default 48).
export function inviteExpiryHours(value = process.env.INVITE_EXPIRY_HOURS) {
  const hours = Number(value);
  return Number.isInteger(hours) && hours >= 1 && hours <= 720 ? hours : 48;
}

// "48 hours" reads oddly in emails, so whole days are shown as days: 48 -> "2 days".
export function expiryLabel(hours: number) {
  const [count, unit] = hours % 24 === 0 ? [hours / 24, "day"] : [hours, "hour"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

export function inviteState(invite: { usedAt: Date | null; expiresAt: Date } | null, now: Date) {
  if (!invite) return "invalid";
  if (invite.usedAt) return "used";
  if (invite.expiresAt <= now) return "expired";
  return "valid";
}
