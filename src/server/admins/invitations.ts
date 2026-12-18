import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/server/db/prisma-client";

export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function findInvitation(token: string) {
  return prisma.adminInvitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, email: true, role: true, usedAt: true, expiresAt: true },
  });
}
