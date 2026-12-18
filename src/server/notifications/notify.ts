import "server-only";
import { after } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import type { NotificationType } from "@/generated/prisma/enums";

type Recipient = { id: string; email: string };

// Creates an in-app notification for every active admin. Takes the transaction client so
// the notification is saved together with the change it is about, or not at all.
export async function notifyAdmins(
  tx: Prisma.TransactionClient,
  notification: { type: NotificationType; message: string; exceptAdminId?: string },
): Promise<Recipient[]> {
  const admins = await tx.admin.findMany({
    where: { status: "ACTIVE", id: { not: notification.exceptAdminId } },
    select: { id: true, email: true },
  });
  await tx.notification.createMany({
    data: admins.map((admin) => ({
      recipientId: admin.id,
      type: notification.type,
      message: notification.message,
    })),
  });
  return admins;
}

// Emails the same admins after the response has been sent, so the person waiting doesn't
// sit through one SMTP call per admin. A failed email is logged; the in-app one is saved.
export function emailAdmins(admins: { email: string }[], send: (to: string) => Promise<unknown>) {
  after(async () => {
    const results = await Promise.allSettled(admins.map((admin) => send(admin.email)));
    for (const result of results) {
      if (result.status === "rejected") console.error("Notification email failed:", result.reason);
    }
  });
}
