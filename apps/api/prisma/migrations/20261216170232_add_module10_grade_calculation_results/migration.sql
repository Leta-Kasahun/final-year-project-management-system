-- CreateEnum
CREATE TYPE "ResultStatus" AS ENUM ('DRAFT', 'FINALIZED', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "ResultHistoryAction" AS ENUM ('CREATED', 'DRAFT_UPDATED', 'FINALIZED', 'PUBLISHED', 'APPEAL_REVISED');

-- CreateTable
CREATE TABLE "FinalResult" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "gradeId" UUID NOT NULL,
    "defenseRecordId" UUID NOT NULL,
    "academicCycleId" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "studentProfileId" UUID NOT NULL,
    "studentUserId" UUID NOT NULL,
    "sourceGradeVersion" INTEGER NOT NULL,
    "documentationMark" DECIMAL(5,2),
    "implementationMark" DECIMAL(5,2),
    "proposalMark" DECIMAL(5,2),
    "individualMark" DECIMAL(5,2),
    "totalMark" DECIMAL(5,2),
    "status" "ResultStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "resultVersion" INTEGER NOT NULL DEFAULT 1,
    "finalizedById" UUID,
    "finalizedAt" TIMESTAMP(3),
    "publishedById" UUID,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinalResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResultHistory" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "resultId" UUID NOT NULL,
    "resultVersion" INTEGER NOT NULL DEFAULT 1,
    "action" "ResultHistoryAction" NOT NULL,
    "previousState" JSONB,
    "newState" JSONB NOT NULL,
    "version" INTEGER NOT NULL,
    "actorId" UUID NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResultHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FinalResult_gradeId_key" ON "FinalResult"("gradeId");

-- CreateIndex
CREATE INDEX "FinalResult_defenseRecordId_idx" ON "FinalResult"("defenseRecordId");

-- CreateIndex
CREATE INDEX "FinalResult_academicCycleId_status_idx" ON "FinalResult"("academicCycleId", "status");

-- CreateIndex
CREATE INDEX "FinalResult_groupId_idx" ON "FinalResult"("groupId");

-- CreateIndex
CREATE INDEX "FinalResult_studentUserId_status_idx" ON "FinalResult"("studentUserId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "FinalResult_defenseRecordId_studentProfileId_key" ON "FinalResult"("defenseRecordId", "studentProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "FinalResult_studentProfileId_academicCycleId_key" ON "FinalResult"("studentProfileId", "academicCycleId");

-- CreateIndex
CREATE INDEX "ResultHistory_resultId_createdAt_idx" ON "ResultHistory"("resultId", "createdAt");

-- CreateIndex
CREATE INDEX "ResultHistory_actorId_idx" ON "ResultHistory"("actorId");

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "Grade"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_defenseRecordId_fkey" FOREIGN KEY ("defenseRecordId") REFERENCES "DefenseRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_academicCycleId_fkey" FOREIGN KEY ("academicCycleId") REFERENCES "AcademicCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_finalizedById_fkey" FOREIGN KEY ("finalizedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultHistory" ADD CONSTRAINT "ResultHistory_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "FinalResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultHistory" ADD CONSTRAINT "ResultHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
