-- CreateEnum
CREATE TYPE "ProjectGroupStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ProjectSubmissionType" AS ENUM ('TITLE', 'PROPOSAL', 'SRS', 'FINAL_REPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "ProjectSubmissionStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REVISION_REQUIRED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ApprovalDecision" AS ENUM ('APPROVED', 'REVISION_REQUIRED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ProgressReportStatus" AS ENUM ('SUBMITTED', 'REVIEWED', 'NEEDS_REVISION');

-- CreateEnum
CREATE TYPE "AssessmentType" AS ENUM ('PROPOSAL', 'FINAL_DEFENSE', 'OTHER');

-- CreateTable
CREATE TABLE "AcademicYear" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "startsAt" DATE NOT NULL,
    "endsAt" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AcademicYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectGroup" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "projectTitle" TEXT,
    "status" "ProjectGroupStatus" NOT NULL DEFAULT 'ACTIVE',
    "academicYearId" UUID NOT NULL,
    "advisorId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupMembership" (
    "groupId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GroupMembership_pkey" PRIMARY KEY ("groupId","studentId")
);

-- CreateTable
CREATE TABLE "ProjectSubmission" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "type" "ProjectSubmissionType" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "ProjectSubmissionStatus" NOT NULL DEFAULT 'SUBMITTED',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprovalReview" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "submissionId" UUID NOT NULL,
    "reviewerId" UUID,
    "decision" "ApprovalDecision" NOT NULL,
    "comments" TEXT,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupProgressReport" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "submittedById" UUID,
    "weekStartingAt" DATE NOT NULL,
    "progressPercentage" DECIMAL(5,2) NOT NULL,
    "summary" TEXT NOT NULL,
    "status" "ProgressReportStatus" NOT NULL DEFAULT 'SUBMITTED',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GroupProgressReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentAssessment" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "evaluatorId" UUID,
    "type" "AssessmentType" NOT NULL,
    "score" DECIMAL(7,2) NOT NULL,
    "maximumScore" DECIMAL(7,2) NOT NULL,
    "assessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AcademicYear_name_key" ON "AcademicYear"("name");

-- CreateIndex
CREATE INDEX "AcademicYear_startsAt_endsAt_idx" ON "AcademicYear"("startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "ProjectGroup_academicYearId_status_idx" ON "ProjectGroup"("academicYearId", "status");

-- CreateIndex
CREATE INDEX "ProjectGroup_advisorId_status_idx" ON "ProjectGroup"("advisorId", "status");

-- CreateIndex
CREATE INDEX "GroupMembership_studentId_idx" ON "GroupMembership"("studentId");

-- CreateIndex
CREATE INDEX "ProjectSubmission_status_submittedAt_idx" ON "ProjectSubmission"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "ProjectSubmission_groupId_type_idx" ON "ProjectSubmission"("groupId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectSubmission_groupId_type_version_key" ON "ProjectSubmission"("groupId", "type", "version");

-- CreateIndex
CREATE INDEX "ApprovalReview_submissionId_reviewedAt_idx" ON "ApprovalReview"("submissionId", "reviewedAt");

-- CreateIndex
CREATE INDEX "ApprovalReview_reviewerId_reviewedAt_idx" ON "ApprovalReview"("reviewerId", "reviewedAt");

-- CreateIndex
CREATE INDEX "ApprovalReview_decision_reviewedAt_idx" ON "ApprovalReview"("decision", "reviewedAt");

-- CreateIndex
CREATE INDEX "GroupProgressReport_status_submittedAt_idx" ON "GroupProgressReport"("status", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "GroupProgressReport_groupId_weekStartingAt_key" ON "GroupProgressReport"("groupId", "weekStartingAt");

-- CreateIndex
CREATE INDEX "StudentAssessment_studentId_type_assessedAt_idx" ON "StudentAssessment"("studentId", "type", "assessedAt");

-- CreateIndex
CREATE INDEX "StudentAssessment_groupId_type_idx" ON "StudentAssessment"("groupId", "type");

-- CreateIndex
CREATE INDEX "StudentAssessment_evaluatorId_assessedAt_idx" ON "StudentAssessment"("evaluatorId", "assessedAt");

-- AddForeignKey
ALTER TABLE "ProjectGroup" ADD CONSTRAINT "ProjectGroup_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectGroup" ADD CONSTRAINT "ProjectGroup_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMembership" ADD CONSTRAINT "GroupMembership_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMembership" ADD CONSTRAINT "GroupMembership_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectSubmission" ADD CONSTRAINT "ProjectSubmission_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalReview" ADD CONSTRAINT "ApprovalReview_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "ProjectSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalReview" ADD CONSTRAINT "ApprovalReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupProgressReport" ADD CONSTRAINT "GroupProgressReport_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupProgressReport" ADD CONSTRAINT "GroupProgressReport_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAssessment" ADD CONSTRAINT "StudentAssessment_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAssessment" ADD CONSTRAINT "StudentAssessment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAssessment" ADD CONSTRAINT "StudentAssessment_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
