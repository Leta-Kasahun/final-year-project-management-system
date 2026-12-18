-- CreateEnum
CREATE TYPE "WeeklyReportStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'REVIEWED');

-- CreateEnum
CREATE TYPE "WeeklyProgressAssessment" AS ENUM ('ON_TRACK', 'NEEDS_ATTENTION', 'AT_RISK');

-- CreateEnum
CREATE TYPE "AdvisorFeedbackType" AS ENUM ('OBSERVATION', 'FOLLOW_UP', 'RECOMMENDATION');

-- CreateTable
CREATE TABLE "WeeklyReport" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "advisorId" UUID NOT NULL,
    "academicCycleId" UUID NOT NULL,
    "reportingWeek" INTEGER NOT NULL,
    "periodStart" TIMESTAMP(3),
    "periodEnd" TIMESTAMP(3),
    "accomplishments" TEXT,
    "incompleteWork" TEXT,
    "challenges" TEXT,
    "recommendations" TEXT,
    "overallAssessment" TEXT,
    "overallProgress" "WeeklyProgressAssessment" NOT NULL DEFAULT 'ON_TRACK',
    "status" "WeeklyReportStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" UUID,
    "reviewComments" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentEvaluation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "weeklyReportId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "advisorId" UUID NOT NULL,
    "academicCycleId" UUID NOT NULL,
    "reportingWeek" INTEGER NOT NULL,
    "completedWork" TEXT,
    "incompleteWork" TEXT,
    "accomplishments" TEXT,
    "challenges" TEXT,
    "rating" INTEGER,
    "feedback" TEXT NOT NULL,
    "comments" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdvisorFeedback" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "advisorId" UUID NOT NULL,
    "studentId" UUID,
    "weeklyReportId" UUID,
    "content" TEXT NOT NULL,
    "type" "AdvisorFeedbackType" NOT NULL DEFAULT 'OBSERVATION',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdvisorFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WeeklyReport_advisorId_status_idx" ON "WeeklyReport"("advisorId", "status");

-- CreateIndex
CREATE INDEX "WeeklyReport_academicCycleId_reportingWeek_idx" ON "WeeklyReport"("academicCycleId", "reportingWeek");

-- CreateIndex
CREATE INDEX "WeeklyReport_status_submittedAt_idx" ON "WeeklyReport"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "WeeklyReport_groupId_createdAt_idx" ON "WeeklyReport"("groupId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyReport_groupId_reportingWeek_key" ON "WeeklyReport"("groupId", "reportingWeek");

-- CreateIndex
CREATE INDEX "StudentEvaluation_studentId_reportingWeek_idx" ON "StudentEvaluation"("studentId", "reportingWeek");

-- CreateIndex
CREATE INDEX "StudentEvaluation_advisorId_createdAt_idx" ON "StudentEvaluation"("advisorId", "createdAt");

-- CreateIndex
CREATE INDEX "StudentEvaluation_groupId_reportingWeek_idx" ON "StudentEvaluation"("groupId", "reportingWeek");

-- CreateIndex
CREATE UNIQUE INDEX "StudentEvaluation_weeklyReportId_studentId_key" ON "StudentEvaluation"("weeklyReportId", "studentId");

-- CreateIndex
CREATE INDEX "AdvisorFeedback_groupId_createdAt_idx" ON "AdvisorFeedback"("groupId", "createdAt");

-- CreateIndex
CREATE INDEX "AdvisorFeedback_advisorId_createdAt_idx" ON "AdvisorFeedback"("advisorId", "createdAt");

-- CreateIndex
CREATE INDEX "AdvisorFeedback_studentId_idx" ON "AdvisorFeedback"("studentId");

-- CreateIndex
CREATE INDEX "AdvisorFeedback_weeklyReportId_idx" ON "AdvisorFeedback"("weeklyReportId");

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "Advisor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_academicCycleId_fkey" FOREIGN KEY ("academicCycleId") REFERENCES "AcademicCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEvaluation" ADD CONSTRAINT "StudentEvaluation_weeklyReportId_fkey" FOREIGN KEY ("weeklyReportId") REFERENCES "WeeklyReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEvaluation" ADD CONSTRAINT "StudentEvaluation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEvaluation" ADD CONSTRAINT "StudentEvaluation_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEvaluation" ADD CONSTRAINT "StudentEvaluation_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "Advisor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentEvaluation" ADD CONSTRAINT "StudentEvaluation_academicCycleId_fkey" FOREIGN KEY ("academicCycleId") REFERENCES "AcademicCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFeedback" ADD CONSTRAINT "AdvisorFeedback_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFeedback" ADD CONSTRAINT "AdvisorFeedback_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "Advisor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFeedback" ADD CONSTRAINT "AdvisorFeedback_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdvisorFeedback" ADD CONSTRAINT "AdvisorFeedback_weeklyReportId_fkey" FOREIGN KEY ("weeklyReportId") REFERENCES "WeeklyReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
