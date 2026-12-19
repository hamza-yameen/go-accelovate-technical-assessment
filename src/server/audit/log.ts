import "server-only";
import type { AuditAction } from "@/generated/prisma/enums";
import { prisma } from "@/server/db/prisma-client";

type Actor = { id: string; name: string; email: string };

// Records one admin action. Called after the change has succeeded. A failed log write is
// reported in the server log but never turns a change that already happened into an error.
export async function logAction(
  actor: Actor,
  action: AuditAction,
  summary: string,
  target?: { type: "survey" | "response" | "resource" | "admin"; id: string },
) {
  try {
    await prisma.auditLog.create({
      data: {
        adminId: actor.id,
        adminName: actor.name,
        adminEmail: actor.email,
        action,
        summary: summary.slice(0, 500),
        targetType: target?.type,
        targetId: target?.id,
      },
    });
  } catch (error) {
    console.error("Audit log write failed:", action, error);
  }
}
