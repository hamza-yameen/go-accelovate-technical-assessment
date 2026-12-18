import "server-only";
import { forbidden, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { hasPermission, type Permission } from "@/config/roles";
import { prisma } from "@/server/db/prisma-client";
import { auth } from "./auth";

export const getCurrentAdmin = cache(async () => {
  // Wait for the real request first. Otherwise prerendering trips over Auth.js's random bytes.
  await connection();
  const session = await auth();
  if (!session?.user?.id) return null;

  return prisma.admin.findFirst({
    where: { id: session.user.id, status: "ACTIVE" },
    select: { id: true, name: true, email: true, role: true },
  });
});

export type CurrentAdmin = NonNullable<Awaited<ReturnType<typeof getCurrentAdmin>>>;

export async function requireAdmin(permission?: Permission) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (permission && !hasPermission(admin.role, permission)) forbidden();
  return admin;
}

export async function withAdminApi(
  permission: Permission | null,
  handler: (admin: CurrentAdmin) => Response | Promise<Response>,
) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return Response.json({ error: "Not signed in." }, { status: 401 });
  }
  if (permission && !hasPermission(admin.role, permission)) {
    return Response.json({ error: "You do not have permission to do this." }, { status: 403 });
  }
  return handler(admin);
}
