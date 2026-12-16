-- CreateEnum
CREATE TYPE "ProjectTitleStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "ProjectTitle" ADD COLUMN     "reviewComment" TEXT,
ADD COLUMN     "status" "ProjectTitleStatus" NOT NULL DEFAULT 'PENDING';
