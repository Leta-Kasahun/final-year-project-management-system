export type AdvisorEvaluationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'RETURNED'
  | 'APPROVED';

export type AdvisorEvaluationHistoryAction =
  | 'CREATED'
  | 'DRAFT_UPDATED'
  | 'SUBMITTED'
  | 'RETURNED'
  | 'RESUBMITTED'
  | 'APPROVED';

export interface AdvisorEvaluationRosterMember {
  studentId: string;
  studentUserId: string;
  studentName: string;
  universityStudentId: string | null;
}

export interface AdvisorEvaluationStudentDto {
  studentId: string;
  studentName: string;
  universityStudentId: string | null;
  cp1Mark: number | null;
  cp2Mark: number | null;
  cp3Mark: number | null;
  cp4Mark: number | null;
  cp5Mark: number | null;
  advisorEvaluationMark: number | null;
}

export interface AdvisorEvaluationSummaryDto {
  id: string | null;
  groupId: string;
  groupName: string;
  academicCycleId: string;
  academicCycleName: string;
  advisorId: string;
  advisorName: string;
  status: AdvisorEvaluationStatus | 'NOT_STARTED';
  version: number;
  rosterCount: number;
  submittedAt: string | null;
  submittedById: string | null;
  returnedAt: string | null;
  returnedById: string | null;
  returnReason: string | null;
  approvedAt: string | null;
  approvedById: string | null;
  submittedVersion: number | null;
  approvedVersion: number | null;
  updatedAt: string | null;
}

export interface AdvisorEvaluationDetailDto extends AdvisorEvaluationSummaryDto {
  rubricVersion: string;
  advisorAssignmentId: string;
  cp6Mark: number | null;
  students: AdvisorEvaluationStudentDto[];
  currentRoster: Array<
    AdvisorEvaluationRosterMember & {
      isInEvaluationSnapshot: boolean;
    }
  >;
  canEdit: boolean;
  canSubmit: boolean;
  canApprove: boolean;
  canReturn: boolean;
}

export interface AdvisorEvaluationHistoryEntryDto {
  id: string;
  evaluationId: string;
  action: AdvisorEvaluationHistoryAction;
  actorId: string;
  actorName: string;
  version: number;
  reason: string | null;
  createdAt: string;
}

export interface SaveAdvisorEvaluationDraftInput {
  expectedVersion: number;
  cp6Mark: number | null;
  students: Array<{
    studentId: string;
    cp1Mark: number | null;
    cp2Mark: number | null;
    cp3Mark: number | null;
    cp4Mark: number | null;
    cp5Mark: number | null;
  }>;
}

export interface PaginatedAdvisorEvaluations {
  items: AdvisorEvaluationSummaryDto[];
  total: number;
  page: number;
  limit: number;
}

export interface PaginatedAdvisorEvaluationHistory {
  items: AdvisorEvaluationHistoryEntryDto[];
  total: number;
  page: number;
  limit: number;
}
