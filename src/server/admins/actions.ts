"use server";

import { hash } from "@node-rs/argon2";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { ROLE_LABELS, STATUS_LABELS } from "@/config/roles";
import { logAction } from "@/server/audit/log";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";
import { sendAdminInvitation, sendAdminJoined } from "@/server/email/emails";
import { emailAdmins, notifyAdmins } from "@/server/notifications/notify";
import { clientIp, rateLimit } from "@/server/security/rate-limit";
import {
  acceptInviteSchema,
  blockedChange,
  expiryLabel,
  inviteExpiryHours,
  inviteSchema,
  inviteState,
  updateAdminSchema,
} from "@/validators/admins";
import { findInvitation, hashToken, newToken } from "./invitations";

export type FormState = {
  ok?: boolean;
  expiresIn?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

const NOT_FOUND = { error: "This admin no longer exists." };
const CHANGED = { error: "This admin was changed by someone else. Reload the page and try again." };

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

export async function inviteAdmin(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("manageAdmins");
  const values = { email: String(formData.get("email") ?? ""), role: String(formData.get("role")) };
  const parsed = inviteSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values };
  const { email, role } = parsed.data;

  if (await prisma.admin.findUnique({ where: { email } })) {
    return { fieldErrors: { email: "This person is already an admin." }, values };
  }

  const hours = inviteExpiryHours();
  const token = newToken();
  const invite = await prisma.adminInvitation.create({
    data: {
      email,
      role,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000),
      invitedById: admin.id,
    },
  });

  try {
    await sendAdminInvitation(email, {
      inviterName: admin.name,
      roleLabel: ROLE_LABELS[role],
      token,
      expiresIn: expiryLabel(hours),
    });
  } catch (error) {
    // Nobody can use an invitation that was never delivered, so don't keep it.
    console.error("Invitation email failed:", error);
    await prisma.adminInvitation.delete({ where: { id: invite.id } });
    return { error: "We couldn't send the email. Check the SMTP settings and try again.", values };
  }

  await logAction(admin, "ADMIN_INVITED", `Invited ${email} as ${ROLE_LABELS[role]}`);
  return { ok: true, expiresIn: expiryLabel(hours) };
}

export async function updateAdmin(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin("manageAdmins");
  const values = {
    name: String(formData.get("name") ?? ""),
    role: String(formData.get("role")),
    status: String(formData.get("status")),
  };
  const parsed = updateAdminSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values };

  const target = await prisma.admin.findUnique({ where: { id: String(id) } });
  if (!target) return { ...NOT_FOUND, values };
  const blocked = blockedChange(target, admin.id, parsed.data);
  if (blocked) return { error: blocked, values };

  // Only if the role is still what we checked, in case someone promoted them meanwhile.
  const { count } = await prisma.admin.updateMany({
    where: { id: target.id, role: target.role },
    data: parsed.data,
  });
  if (count === 0) return { ...CHANGED, values };

  const changes = [
    target.name !== parsed.data.name && `name "${target.name}" → "${parsed.data.name}"`,
    target.role !== parsed.data.role &&
      `role ${ROLE_LABELS[target.role]} → ${ROLE_LABELS[parsed.data.role]}`,
    target.status !== parsed.data.status &&
      `status ${STATUS_LABELS[target.status]} → ${STATUS_LABELS[parsed.data.status]}`,
  ].filter(Boolean);
  if (changes.length) {
    await logAction(
      admin,
      "ADMIN_UPDATED",
      `Updated ${target.name} (${target.email}): ${changes.join(", ")}`,
      { type: "admin", id: target.id },
    );
  }

  revalidatePath("/admin", "layout");
  return { ok: true, values };
}

export async function deleteAdmin(id: string): Promise<{ error?: string }> {
  const admin = await requireAdmin("manageAdmins");
  const target = await prisma.admin.findUnique({ where: { id: String(id) } });
  if (!target) return NOT_FOUND;
  const blocked = blockedChange(target, admin.id, "delete");
  if (blocked) return { error: blocked };

  const { count } = await prisma.admin.deleteMany({ where: { id: target.id, role: target.role } });
  if (count === 0) return CHANGED;

  await logAction(admin, "ADMIN_DELETED", `Deleted ${target.name} (${target.email})`, {
    type: "admin",
    id: target.id,
  });
  revalidatePath("/admin", "layout");
  return {};
}

const INVITE_ERRORS = {
  invalid: "This invitation link isn't valid. Ask an admin to send a new one.",
  used: "This invitation has already been used. Sign in instead.",
  expired: "This invitation has expired. Ask an admin to send a new one.",
};

class InviteTakenError extends Error {}

// Public: the token in the link is what proves the person was invited.
export async function acceptInvitation(
  token: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { name: String(formData.get("name") ?? "") };
  if (!rateLimit(`invite-accept:${clientIp(await headers())}`, 10, 15 * 60 * 1000)) {
    return { error: "Too many attempts. Please wait 15 minutes and try again.", values };
  }
  const parsed = acceptInviteSchema.safeParse({
    name: values.name,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values };

  const now = new Date();
  const invite = await findInvitation(String(token));
  const state = inviteState(invite, now);
  if (state !== "valid") return { error: INVITE_ERRORS[state], values };
  if (!invite) return { error: INVITE_ERRORS.invalid, values };

  const { name, password } = parsed.data;
  const passwordHash = await hash(password);
  const message = `${name} (${invite.email}) accepted the invitation and joined as ${ROLE_LABELS[invite.role]}.`;

  let others: { email: string }[];
  let joined: { id: string; name: string; email: string };
  try {
    [joined, others] = await prisma.$transaction(async (tx) => {
      // Marks the invite used only if it still is unused and unexpired, so it works once.
      const { count } = await tx.adminInvitation.updateMany({
        where: { id: invite.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (count === 0) throw new InviteTakenError();

      const created = await tx.admin.create({
        data: { email: invite.email, name, passwordHash, role: invite.role },
      });
      const recipients = await notifyAdmins(tx, {
        type: "INVITATION_ACCEPTED",
        message,
        exceptAdminId: created.id,
      });
      return [created, recipients] as const;
    });
  } catch (error) {
    if (error instanceof InviteTakenError) return { error: INVITE_ERRORS.used, values };
    if ((error as { code?: string }).code === "P2002") {
      return { error: "An admin with this email already exists. Sign in instead.", values };
    }
    throw error;
  }

  await logAction(joined, "INVITATION_ACCEPTED", `Joined as ${ROLE_LABELS[invite.role]}`, {
    type: "admin",
    id: joined.id,
  });
  emailAdmins(others, (to) =>
    sendAdminJoined(to, { name, email: invite.email, roleLabel: ROLE_LABELS[invite.role] }),
  );

  return { ok: true };
}
