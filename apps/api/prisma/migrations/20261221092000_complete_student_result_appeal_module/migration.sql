-- Extend NotificationType with appeal lifecycle events
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'APPEAL_SUBMITTED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'APPEAL_INFO_REQUESTED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'APPEAL_ASSIGNED';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'APPEAL_CORRECTION_COMPLETED';

-- Extend AppealStatus with complete workflow states
ALTER TYPE "AppealStatus" ADD VALUE IF NOT EXISTS 'RETURNED_FOR_INFORMATION';
ALTER TYPE "AppealStatus" ADD VALUE IF NOT EXISTS 'APPROVED';
ALTER TYPE "AppealStatus" ADD VALUE IF NOT EXISTS 'PARTIALLY_APPROVED';
ALTER TYPE "AppealStatus" ADD VALUE IF NOT EXISTS 'REJECTED';

-- Create Appeal Module enums
CREATE TYPE "AppealComponentType" AS ENUM ('DOCUMENTATION', 'IMPLEMENTATION', 'PROPOSAL', 'ADVISOR_EVALUATION');
CREATE TYPE "AppealAdvisorCriterion" AS ENUM ('CP1', 'CP2', 'CP3', 'CP4', 'CP5', 'CP6');
CREATE TYPE "AppealComponentDecisionType" AS ENUM ('ACCEPTED', 'REJECTED');
CREATE TYPE "AppealOverallRecommendation" AS ENUM ('APPROVE', 'PARTIALLY_APPROVE', 'REJECT');
CREATE TYPE "AppealCorrectionStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'COMPLETED', 'FAILED');
CREATE TYPE "AppealDocumentContext" AS ENUM ('INITIAL_SUBMISSION', 'ADDITIONAL_INFORMATION');
CREATE TYPE "AppealHistoryAction" AS ENUM (
  'SUBMITTED',
  'INFO_REQUESTED',
  'INFO_SUBMITTED',
  'COMMITTEE_ASSIGNED',
  'REVIEW_REQUESTED',
  'REVIEW_SUBMITTED',
  'ADVISOR_CLARIFICATION_ADDED',
  'INDEPENDENT_REVIEWER_ASSIGNED',
  'COMPONENT_DECIDED',
  'FINAL_DECISION_RECORDED',
  'CORRECTION_AUTHORIZED',
  'CORRECTION_COMPLETED',
  'CORRECTION_FAILED',
  'CLOSED',
  'REOPENED'
);

-- Non-destructively evolve Appeal table
ALTER TABLE "Appeal" ALTER COLUMN "gradeId" DROP NOT NULL;
ALTER TABLE "Appeal" ALTER COLUMN "explanation" DROP NOT NULL;

ALTER TABLE "Appeal"
  ADD COLUMN IF NOT EXISTS "referenceCode" TEXT,
  ADD COLUMN IF NOT EXISTS "studentUserId" UUID,
  ADD COLUMN IF NOT EXISTS "groupId" UUID,
  ADD COLUMN IF NOT EXISTS "academicCycleId" UUID,
  ADD COLUMN IF NOT EXISTS "finalResultId" UUID,
  ADD COLUMN IF NOT EXISTS "resultPublishedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "deadlineAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "originalResultSnapshot" JSONB,
  ADD COLUMN IF NOT EXISTS "studentConfirmedAccuracy" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "assignedCommitteeUserId" UUID,
  ADD COLUMN IF NOT EXISTS "assignedById" UUID,
  ADD COLUMN IF NOT EXISTS "assignedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "independentReviewerUserId" UUID,
  ADD COLUMN IF NOT EXISTS "departmentHeadInternalNotes" TEXT,
  ADD COLUMN IF NOT EXISTS "finalDecisionExplanation" TEXT,
  ADD COLUMN IF NOT EXISTS "decidedById" UUID,
  ADD COLUMN IF NOT EXISTS "decidedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "correctionStatus" "AppealCorrectionStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
  ADD COLUMN IF NOT EXISTS "correctionReferenceId" TEXT,
  ADD COLUMN IF NOT EXISTS "correctionResultVersion" INTEGER,
  ADD COLUMN IF NOT EXISTS "correctionCompletedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "correctionError" TEXT,
  ADD COLUMN IF NOT EXISTS "closedById" UUID,
  ADD COLUMN IF NOT EXISTS "closedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "closureReason" TEXT,
  ADD COLUMN IF NOT EXISTS "reopenCount" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS "Appeal_referenceCode_key" ON "Appeal"("referenceCode");
CREATE UNIQUE INDEX IF NOT EXISTS "Appeal_finalResultId_key" ON "Appeal"("finalResultId");
CREATE INDEX IF NOT EXISTS "Appeal_studentUserId_status_idx" ON "Appeal"("studentUserId", "status");
CREATE INDEX IF NOT EXISTS "Appeal_assignedCommitteeUserId_status_idx" ON "Appeal"("assignedCommitteeUserId", "status");
CREATE INDEX IF NOT EXISTS "Appeal_academicCycleId_status_idx" ON "Appeal"("academicCycleId", "status");
CREATE INDEX IF NOT EXISTS "Appeal_groupId_idx" ON "Appeal"("groupId");
CREATE INDEX IF NOT EXISTS "Appeal_correctionStatus_idx" ON "Appeal"("correctionStatus");

ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_academicCycleId_fkey" FOREIGN KEY ("academicCycleId") REFERENCES "AcademicCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_finalResultId_fkey" FOREIGN KEY ("finalResultId") REFERENCES "FinalResult"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_assignedCommitteeUserId_fkey" FOREIGN KEY ("assignedCommitteeUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_independentReviewerUserId_fkey" FOREIGN KEY ("independentReviewerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Appeal" ADD CONSTRAINT "Appeal_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Create AppealComponent
CREATE TABLE "AppealComponent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appealId" UUID NOT NULL,
  "componentType" "AppealComponentType" NOT NULL,
  "maxMark" DECIMAL(5,2) NOT NULL,
  "originalMark" DECIMAL(5,2),
  "explanation" TEXT NOT NULL,
  "advisorCriteria" "AppealAdvisorCriterion"[] NOT NULL DEFAULT ARRAY[]::"AppealAdvisorCriterion"[],
  "originalCriteriaSnapshot" JSONB,
  "advisorClarification" TEXT,
  "advisorClarificationById" UUID,
  "advisorClarificationAt" TIMESTAMP(3),
  "decision" "AppealComponentDecisionType",
  "decisionReason" TEXT,
  "revisedMark" DECIMAL(5,2),
  "revisedCriteria" JSONB,
  "decidedById" UUID,
  "decidedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AppealComponent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppealComponent_appealId_componentType_key" ON "AppealComponent"("appealId", "componentType");
CREATE INDEX "AppealComponent_appealId_idx" ON "AppealComponent"("appealId");
ALTER TABLE "AppealComponent" ADD CONSTRAINT "AppealComponent_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealComponent" ADD CONSTRAINT "AppealComponent_advisorClarificationById_fkey" FOREIGN KEY ("advisorClarificationById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AppealComponent" ADD CONSTRAINT "AppealComponent_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Create AppealInfoRequest
CREATE TABLE "AppealInfoRequest" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appealId" UUID NOT NULL,
  "requestedById" UUID NOT NULL,
  "message" TEXT NOT NULL,
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "studentResponse" TEXT,
  "respondedAt" TIMESTAMP(3),
  CONSTRAINT "AppealInfoRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AppealInfoRequest_appealId_requestedAt_idx" ON "AppealInfoRequest"("appealId", "requestedAt");
ALTER TABLE "AppealInfoRequest" ADD CONSTRAINT "AppealInfoRequest_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealInfoRequest" ADD CONSTRAINT "AppealInfoRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Create AppealDocument
CREATE TABLE "AppealDocument" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appealId" UUID NOT NULL,
  "uploadedById" UUID NOT NULL,
  "context" "AppealDocumentContext" NOT NULL DEFAULT 'INITIAL_SUBMISSION',
  "infoRequestId" UUID,
  "originalName" TEXT NOT NULL,
  "storedPath" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "sha256" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppealDocument_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AppealDocument_appealId_createdAt_idx" ON "AppealDocument"("appealId", "createdAt");
ALTER TABLE "AppealDocument" ADD CONSTRAINT "AppealDocument_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealDocument" ADD CONSTRAINT "AppealDocument_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AppealDocument" ADD CONSTRAINT "AppealDocument_infoRequestId_fkey" FOREIGN KEY ("infoRequestId") REFERENCES "AppealInfoRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Create AppealReview
CREATE TABLE "AppealReview" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appealId" UUID NOT NULL,
  "reviewerId" UUID NOT NULL,
  "versionNumber" INTEGER NOT NULL,
  "overallRecommendation" "AppealOverallRecommendation" NOT NULL,
  "overallSummary" TEXT NOT NULL,
  "studentVisibleSummary" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppealReview_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppealReview_appealId_versionNumber_key" ON "AppealReview"("appealId", "versionNumber");
CREATE INDEX "AppealReview_appealId_submittedAt_idx" ON "AppealReview"("appealId", "submittedAt");
CREATE INDEX "AppealReview_reviewerId_idx" ON "AppealReview"("reviewerId");
ALTER TABLE "AppealReview" ADD CONSTRAINT "AppealReview_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealReview" ADD CONSTRAINT "AppealReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Create AppealReviewComponent
CREATE TABLE "AppealReviewComponent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "reviewId" UUID NOT NULL,
  "appealComponentId" UUID NOT NULL,
  "finding" TEXT NOT NULL,
  "recommendation" "AppealComponentDecisionType" NOT NULL,
  "recommendedMark" DECIMAL(5,2),
  "recommendedCriteria" JSONB,
  "internalNotes" TEXT,
  CONSTRAINT "AppealReviewComponent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppealReviewComponent_reviewId_appealComponentId_key" ON "AppealReviewComponent"("reviewId", "appealComponentId");
CREATE INDEX "AppealReviewComponent_reviewId_idx" ON "AppealReviewComponent"("reviewId");
ALTER TABLE "AppealReviewComponent" ADD CONSTRAINT "AppealReviewComponent_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "AppealReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealReviewComponent" ADD CONSTRAINT "AppealReviewComponent_appealComponentId_fkey" FOREIGN KEY ("appealComponentId") REFERENCES "AppealComponent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Create AppealComponentDecisionHistory
CREATE TABLE "AppealComponentDecisionHistory" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appealId" UUID NOT NULL,
  "appealComponentId" UUID NOT NULL,
  "decidedById" UUID NOT NULL,
  "decision" "AppealComponentDecisionType" NOT NULL,
  "reason" TEXT NOT NULL,
  "revisedMark" DECIMAL(5,2),
  "revisedCriteria" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppealComponentDecisionHistory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AppealComponentDecisionHistory_appealId_createdAt_idx" ON "AppealComponentDecisionHistory"("appealId", "createdAt");
CREATE INDEX "AppealComponentDecisionHistory_appealComponentId_idx" ON "AppealComponentDecisionHistory"("appealComponentId");
ALTER TABLE "AppealComponentDecisionHistory" ADD CONSTRAINT "AppealComponentDecisionHistory_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealComponentDecisionHistory" ADD CONSTRAINT "AppealComponentDecisionHistory_appealComponentId_fkey" FOREIGN KEY ("appealComponentId") REFERENCES "AppealComponent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealComponentDecisionHistory" ADD CONSTRAINT "AppealComponentDecisionHistory_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Create AppealHistory
CREATE TABLE "AppealHistory" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appealId" UUID NOT NULL,
  "actorId" UUID NOT NULL,
  "actorRole" "UserRole" NOT NULL,
  "action" "AppealHistoryAction" NOT NULL,
  "fromStatus" "AppealStatus",
  "toStatus" "AppealStatus",
  "reason" TEXT,
  "previousState" JSONB,
  "newState" JSONB,
  "isInternal" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppealHistory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AppealHistory_appealId_createdAt_idx" ON "AppealHistory"("appealId", "createdAt");
CREATE INDEX "AppealHistory_actorId_idx" ON "AppealHistory"("actorId");
ALTER TABLE "AppealHistory" ADD CONSTRAINT "AppealHistory_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealHistory" ADD CONSTRAINT "AppealHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Create AppealNotificationLog
CREATE TABLE "AppealNotificationLog" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "appealId" UUID NOT NULL,
  "recipientId" UUID NOT NULL,
  "eventKey" TEXT NOT NULL,
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppealNotificationLog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppealNotificationLog_appealId_recipientId_eventKey_key" ON "AppealNotificationLog"("appealId", "recipientId", "eventKey");
CREATE INDEX "AppealNotificationLog_appealId_idx" ON "AppealNotificationLog"("appealId");
ALTER TABLE "AppealNotificationLog" ADD CONSTRAINT "AppealNotificationLog_appealId_fkey" FOREIGN KEY ("appealId") REFERENCES "Appeal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AppealNotificationLog" ADD CONSTRAINT "AppealNotificationLog_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
