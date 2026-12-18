-- CreateEnum
CREATE TYPE "AdvisorEvaluationStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'RETURNED', 'APPROVED');

-- CreateEnum
CREATE TYPE "AdvisorEvaluationHistoryAction" AS ENUM ('CREATED', 'DRAFT_UPDATED', 'SUBMITTED', 'RETURNED', 'RESUBMITTED', 'APPROVED');

-- AlterTable
ALTER TABLE "FinalResult"
ADD COLUMN "advisorEvaluationId" UUID,
ADD COLUMN "advisorEvaluationVersion" INTEGER,
ADD COLUMN "advisorEvaluationRubricVersion" TEXT,
ADD COLUMN "advisorEvaluationSnapshot" JSONB;

-- CreateTable
CREATE TABLE "AdvisorFinalEvaluation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "academicCycleId" UUID NOT NULL,
    "advisorId" UUID NOT NULL,
    "advisorAssignmentId" UUID NOT NULL,
    "status" "AdvisorEvaluationStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "rubricVersion" TEXT NOT NULL DEFAULT 'M10-AE-RUBRIC-V1',
    "cp6Mark" DECIMAL(4,2),
    "rosterSnapshot" JSONB,
    "returnReason" TEXT,
    "createdById" UUID NOT NULL,
    "updatedById" UUID NOT NULL,
    "submittedById" UUID,
    "returnedById" UUID,
    "approvedById" UUID,
    "submittedAt" TIMESTAMP(3),
    "returnedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "submittedVersion" INTEGER,
    "approvedVersion" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdvisorFinalEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdvisorFinalEvaluationStudent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "evaluationId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "cp1Mark" DECIMAL(4,2),
    "cp2Mark" DECIMAL(4,2),
    "cp3Mark" DECIMAL(4,2),
    "cp4Mark" DECIMAL(4,2),
    "cp5Mark" DECIMAL(4,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdvisorFinalEvaluationStudent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdvisorFinalEvaluationHistory" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "evaluationId" UUID NOT NULL,
    "action" "AdvisorEvaluationHistoryAction" NOT NULL,
    "version" INTEGER NOT NULL,
    "actorId" UUID NOT NULL,
    "reason" TEXT,
    "previousState" JSONB,
    "newState" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdvisorFinalEvaluationHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdvisorFinalEvaluation_academicCycleId_status_idx" ON "AdvisorFinalEvaluation"("academicCycleId", "status");

-- CreateIndex
CREATE INDEX "AdvisorFinalEvaluation_advisorId_academicCycleId_idx" ON "AdvisorFinalEvaluation"("advisorId", "academicCycleId");

-- CreateIndex
CREATE UNIQUE INDEX "AdvisorFinalEvaluation_groupId_academicCycleId_key" ON "AdvisorFinalEvaluation"("groupId", "academicCycleId");

-- CreateIndex
CREATE INDEX "AdvisorFinalEvaluationStudent_studentId_idx" ON "AdvisorFinalEvaluationStudent"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "AdvisorFinalEvaluationStudent_evaluationId_studentId_key" ON "AdvisorFinalEvaluationStudent"("evaluationId", "studentId");

-- CreateIndex
CREATE INDEX "AdvisorFinalEvaluationHistory_evaluationId_createdAt_idx" ON "AdvisorFinalEvaluationHistory"("evaluationId", "createdAt");

-- CreateIndex
CREATE INDEX "AdvisorFinalEvaluationHistory_actorId_idx" ON "AdvisorFinalEvaluationHistory"("actorId");

-- AddForeignKey
ALTER TABLE "FinalResult" ADD CONSTRAINT "FinalResult_advisorEvaluationId_fkey" FOREIGN KEY ("advisorEvaluationId") REFERENCES "AdvisorFinalEvaluation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_academicCycleId_fkey" FOREIGN KEY ("academicCycleId") REFERENCES "AcademicCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "Advisor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_advisorAssignmentId_fkey" FOREIGN KEY ("advisorAssignmentId") REFERENCES "AdvisorAssignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_returnedById_fkey" FOREIGN KEY ("returnedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluation" ADD CONSTRAINT "AdvisorFinalEvaluation_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluationStudent" ADD CONSTRAINT "AdvisorFinalEvaluationStudent_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "AdvisorFinalEvaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluationStudent" ADD CONSTRAINT "AdvisorFinalEvaluationStudent_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluationHistory" ADD CONSTRAINT "AdvisorFinalEvaluationHistory_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "AdvisorFinalEvaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFinalEvaluationHistory" ADD CONSTRAINT "AdvisorFinalEvaluationHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
