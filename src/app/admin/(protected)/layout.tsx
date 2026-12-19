import { Suspense } from "react";
import { LoadingState } from "@/components/common/loading-state";
import { AdminShell } from "@/components/layout/admin-shell";
import { EnvironmentBadge } from "@/components/layout/environment-badge";
import { NotificationBell } from "@/components/layout/notification-bell";
import { requireAdmin } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma-client";

export default function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl p-6">
          <LoadingState label="Loading admin portal…" />
        </div>
      }
    >
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [unreadCount, latest] = await Promise.all([
    prisma.notification.count({ where: { recipientId: admin.id, readAt: null } }),
    prisma.notification.findMany({
      where: { recipientId: admin.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, message: true, createdAt: true, readAt: true },
    }),
  ]);

  return (
    <AdminShell
      admin={{ name: admin.name, email: admin.email, role: admin.role }}
      bell={
        <>
          <EnvironmentBadge className="mr-1" />
          <NotificationBell
            unreadCount={unreadCount}
            notifications={latest.map((n) => ({
              id: n.id,
              message: n.message,
              createdAt: n.createdAt.toISOString(),
              read: n.readAt !== null,
            }))}
          />
        </>
      }
    >
      {children}
    </AdminShell>
  );
}
