-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('SIGNED_IN', 'SIGNED_OUT', 'ADMIN_INVITED', 'INVITATION_ACCEPTED', 'ADMIN_UPDATED', 'ADMIN_DELETED', 'SURVEY_CREATED', 'SURVEY_UPDATED', 'SURVEY_PUBLISHED', 'SURVEY_UNPUBLISHED', 'SURVEY_DUPLICATED', 'SURVEY_DELETED', 'RESPONSE_APPROVED', 'RESPONSE_REJECTED', 'RESOURCE_UPDATED', 'RESOURCE_ACTIVATED', 'RESOURCE_INACTIVATED', 'RESOURCE_DELETED');

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "adminName" TEXT NOT NULL,
    "adminEmail" TEXT NOT NULL,
    "action" "AuditAction" NOT NULL,
    "summary" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_adminId_createdAt_idx" ON "AuditLog"("adminId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;

