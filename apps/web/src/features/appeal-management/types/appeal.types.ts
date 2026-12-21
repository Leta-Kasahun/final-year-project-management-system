export type AppealStatus =
  | "SUBMITTED"
  | "RETURNED_FOR_INFORMATION"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "PARTIALLY_APPROVED"
  | "REJECTED"
  | "CLOSED";

export type AppealComponentType =
  | "DOCUMENTATION"
  | "IMPLEMENTATION"
  | "PROPOSAL"
  | "ADVISOR_EVALUATION";

export type AppealAdvisorCriterion = "CP1" | "CP2" | "CP3" | "CP4" | "CP5" | "CP6";
export type AppealComponentDecisionType = "ACCEPTED" | "REJECTED";
export type AppealOverallRecommendation = "APPROVE" | "PARTIALLY_APPROVE" | "REJECT";
export type AppealCorrectionStatus = "NOT_REQUIRED" | "PENDING" | "COMPLETED" | "FAILED";

export interface AdvisorCriteriaSnapshot {
  cp1Mark: number;
  cp2Mark: number;
  cp3Mark: number;
  cp4Mark: number;
  cp5Mark: number;
  cp6Mark: number;
  individualMark: number;
}

export interface ResultSnapshotData {
  finalResultId: string;
  documentationMark: number | null;
  implementationMark: number | null;
  proposalMark: number | null;
  individualMark: number | null;
  totalMark: number | null;
  resultVersion: number;
  publishedAt: string | null;
  advisorEvaluationSnapshot: AdvisorCriteriaSnapshot | null;
}

export interface EligibleResultDto {
  finalResultId: string;
  academicCycleName: string;
  groupName: string;
  projectTitle: string | null;
  documentationMark: number | null;
  implementationMark: number | null;
  proposalMark: number | null;
  individualMark: number | null;
  totalMark: number | null;
  advisorEvaluationBreakdown: AdvisorCriteriaSnapshot | null;
  publishedAt: string;
  deadlineAt: string;
  isWithinDeadline: boolean;
  daysRemaining: number;
  hasExistingAppeal: boolean;
  existingAppealId: string | null;
  existingAppealStatus: AppealStatus | null;
  eligible: boolean;
  ineligibilityReason: string | null;
}

export interface AppealUserOption {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  studentId: string | null;
  role: string;
}

export interface AppealDocumentDto {
  id: string;
  context: "INITIAL_SUBMISSION" | "ADDITIONAL_INFORMATION";
  infoRequestId: string | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByName: string;
  createdAt: string;
}

export interface AppealInfoRequestDto {
  id: string;
  message: string;
  requestedByName: string;
  requestedAt: string;
  studentResponse: string | null;
  respondedAt: string | null;
  documents: AppealDocumentDto[];
}

export interface AppealComponentDto {
  id: string;
  componentType: AppealComponentType;
  label: string;
  maxMark: number;
  originalMark: number | null;
  explanation: string;
  advisorCriteria: AppealAdvisorCriterion[];
  originalCriteriaSnapshot: Record<string, number> | null;
  advisorClarification: string | null;
  advisorClarificationByName: string | null;
  advisorClarificationAt: string | null;
  decision: AppealComponentDecisionType | null;
  decisionReason: string | null;
  revisedMark: number | null;
  revisedCriteria: Record<string, number> | null;
  decidedByName: string | null;
  decidedAt: string | null;
}

export interface AppealReviewComponentDto {
  id: string;
  appealComponentId: string;
  componentType: AppealComponentType;
  finding: string;
  recommendation: AppealComponentDecisionType;
  recommendedMark: number | null;
  recommendedCriteria: Record<string, number> | null;
  internalNotes?: string | null;
}

export interface AppealReviewDto {
  id: string;
  versionNumber: number;
  reviewerName: string;
  overallRecommendation: AppealOverallRecommendation;
  overallSummary?: string;
  studentVisibleSummary: string | null;
  submittedAt: string;
  components: AppealReviewComponentDto[];
}

export interface AppealHistoryDto {
  id: string;
  action: string;
  actorName: string;
  actorRole: string;
  fromStatus: AppealStatus | null;
  toStatus: AppealStatus | null;
  reason: string | null;
  previousState: unknown;
  newState: unknown;
  isInternal: boolean;
  createdAt: string;
}

export interface AppealSummaryDto {
  id: string;
  referenceCode: string | null;
  status: AppealStatus;
  studentName: string;
  studentUniversityId: string | null;
  groupId: string | null;
  groupName: string | null;
  academicCycleName: string | null;
  projectTitle: string | null;
  finalResultId: string | null;
  challengedComponents: AppealComponentType[];
  documentCount: number;
  reviewCount: number;
  assignedCommitteeId: string | null;
  assignedCommitteeName: string | null;
  correctionStatus: AppealCorrectionStatus;
  resultPublishedAt: string | null;
  deadlineAt: string | null;
  reopenCount: number;
  submittedAt: string;
  updatedAt: string;
}

export interface AppealDetailDto extends AppealSummaryDto {
  studentConfirmedAccuracy: boolean;
  originalResultSnapshot: ResultSnapshotData | null;
  currentResultSnapshot: ResultSnapshotData | null;
  independentReviewerId: string | null;
  independentReviewerName: string | null;
  originalAdvisorUserId: string | null;
  originalAdvisorName: string | null;
  departmentHeadInternalNotes?: string | null;
  finalDecisionExplanation: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
  correctionReferenceId: string | null;
  correctionResultVersion: number | null;
  correctionCompletedAt: string | null;
  correctionError: string | null;
  closedByName: string | null;
  closedAt: string | null;
  closureReason: string | null;
  components: AppealComponentDto[];
  documents: AppealDocumentDto[];
  infoRequests: AppealInfoRequestDto[];
  reviews: AppealReviewDto[];
  componentDecisionHistory: Array<{
    id: string;
    appealComponentId: string;
    componentType: AppealComponentType;
    decidedByName: string;
    decision: AppealComponentDecisionType;
    reason: string;
    revisedMark: number | null;
    revisedCriteria: Record<string, number> | null;
    createdAt: string;
  }>;
  history: AppealHistoryDto[];
}

export interface PaginatedAppeals {
  items: AppealSummaryDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListAppealsParams {
  page?: number;
  limit?: number;
  status?: AppealStatus | "";
  componentType?: AppealComponentType | "";
  correctionStatus?: AppealCorrectionStatus | "";
  search?: string;
}
