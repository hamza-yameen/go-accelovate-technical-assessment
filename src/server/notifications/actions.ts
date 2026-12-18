"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";

// recipientId in the where clause means an admin can only touch their own notifications.
export async function markNotificationRead(id: string) {
  const admin = await requireAdmin();
  await prisma.notification.updateMany({
    where: { id: String(id), recipientId: admin.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/admin", "layout");
}

export async function markAllNotificationsRead() {
  const admin = await requireAdmin();
  await prisma.notification.updateMany({
    where: { recipientId: admin.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/admin", "layout");
}
