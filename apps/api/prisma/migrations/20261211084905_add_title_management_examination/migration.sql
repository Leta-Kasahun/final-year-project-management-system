-- CreateEnum
CREATE TYPE "TitleRoundStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED_TITLE_SELECTED', 'ALL_REJECTED');

-- CreateEnum
CREATE TYPE "TitleDecisionType" AS ENUM ('APPROVED', 'REJECTED_ALL');

-- CreateTable
CREATE TABLE "TitleSubmissionRound" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "roundNumber" INTEGER NOT NULL,
    "status" "TitleRoundStatus" NOT NULL DEFAULT 'DRAFT',
    "createdById" UUID NOT NULL,
    "submittedById" UUID,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TitleSubmissionRound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectTitle" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "roundId" UUID NOT NULL,
    "slotIndex" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "normalizedTitle" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "fileName" TEXT,
    "filePath" TEXT,
    "mimeType" TEXT,
    "fileSizeBytes" INTEGER,
    "uploadedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectTitle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TitleDecision" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "roundId" UUID NOT NULL,
    "decisionType" "TitleDecisionType" NOT NULL,
    "selectedTitleId" UUID,
    "feedback" TEXT,
    "decidedById" UUID NOT NULL,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TitleDecision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TitleSubmissionRound_groupId_status_idx" ON "TitleSubmissionRound"("groupId", "status");

-- CreateIndex
CREATE INDEX "TitleSubmissionRound_status_submittedAt_idx" ON "TitleSubmissionRound"("status", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "TitleSubmissionRound_groupId_roundNumber_key" ON "TitleSubmissionRound"("groupId", "roundNumber");

-- CreateIndex
CREATE INDEX "ProjectTitle_roundId_idx" ON "ProjectTitle"("roundId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectTitle_roundId_slotIndex_key" ON "ProjectTitle"("roundId", "slotIndex");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectTitle_roundId_normalizedTitle_key" ON "ProjectTitle"("roundId", "normalizedTitle");

-- CreateIndex
CREATE UNIQUE INDEX "TitleDecision_roundId_key" ON "TitleDecision"("roundId");

-- CreateIndex
CREATE UNIQUE INDEX "TitleDecision_selectedTitleId_key" ON "TitleDecision"("selectedTitleId");

-- CreateIndex
CREATE INDEX "TitleDecision_decidedById_decidedAt_idx" ON "TitleDecision"("decidedById", "decidedAt");

-- AddForeignKey
ALTER TABLE "TitleSubmissionRound" ADD CONSTRAINT "TitleSubmissionRound_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TitleSubmissionRound" ADD CONSTRAINT "TitleSubmissionRound_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TitleSubmissionRound" ADD CONSTRAINT "TitleSubmissionRound_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTitle" ADD CONSTRAINT "ProjectTitle_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "TitleSubmissionRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTitle" ADD CONSTRAINT "ProjectTitle_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TitleDecision" ADD CONSTRAINT "TitleDecision_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "TitleSubmissionRound"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TitleDecision" ADD CONSTRAINT "TitleDecision_selectedTitleId_fkey" FOREIGN KEY ("selectedTitleId") REFERENCES "ProjectTitle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TitleDecision" ADD CONSTRAINT "TitleDecision_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
