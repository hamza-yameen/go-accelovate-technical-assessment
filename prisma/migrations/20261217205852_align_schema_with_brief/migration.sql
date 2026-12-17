-- AlterEnum
BEGIN;
CREATE TYPE "FieldType_new" AS ENUM ('SHORT_TEXT', 'LONG_TEXT', 'NUMBER', 'EMAIL', 'PHONE', 'URL', 'SELECT', 'RADIO', 'MULTI_SELECT', 'TIME', 'DAY_OF_WEEK', 'IMAGE', 'SECTION_HEADING', 'TERMS');
ALTER TABLE "SurveyField" ALTER COLUMN "type" TYPE "FieldType_new" USING ("type"::text::"FieldType_new");
ALTER TYPE "FieldType" RENAME TO "FieldType_old";
ALTER TYPE "FieldType_new" RENAME TO "FieldType";
DROP TYPE "public"."FieldType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "AdminInvitation" DROP CONSTRAINT "AdminInvitation_invitedById_fkey";

-- DropForeignKey
ALTER TABLE "Resource" DROP CONSTRAINT "Resource_sourceResponseId_fkey";

-- AlterTable
ALTER TABLE "AdminInvitation" ADD COLUMN     "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
ALTER COLUMN "invitedById" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Resource" ALTER COLUMN "sourceResponseId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Survey" ADD COLUMN     "archivedAt" TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "AdminInvitation" ADD CONSTRAINT "AdminInvitation_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "Admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_sourceResponseId_fkey" FOREIGN KEY ("sourceResponseId") REFERENCES "SurveyResponse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

