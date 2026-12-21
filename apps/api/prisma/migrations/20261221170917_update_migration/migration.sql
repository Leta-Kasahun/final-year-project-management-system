/*
  Warnings:

  - The values [DECIDED] on the enum `AppealStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "AppealStatus_new" AS ENUM ('SUBMITTED', 'RETURNED_FOR_INFORMATION', 'UNDER_REVIEW', 'APPROVED', 'PARTIALLY_APPROVED', 'REJECTED', 'CLOSED');
ALTER TABLE "public"."Appeal" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Appeal" ALTER COLUMN "status" TYPE "AppealStatus_new" USING ("status"::text::"AppealStatus_new");
ALTER TABLE "AppealHistory" ALTER COLUMN "fromStatus" TYPE "AppealStatus_new" USING ("fromStatus"::text::"AppealStatus_new");
ALTER TABLE "AppealHistory" ALTER COLUMN "toStatus" TYPE "AppealStatus_new" USING ("toStatus"::text::"AppealStatus_new");
ALTER TYPE "AppealStatus" RENAME TO "AppealStatus_old";
ALTER TYPE "AppealStatus_new" RENAME TO "AppealStatus";
DROP TYPE "public"."AppealStatus_old";
ALTER TABLE "Appeal" ALTER COLUMN "status" SET DEFAULT 'SUBMITTED';
COMMIT;
