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

export const ADVISOR_EVALUATION_RUBRIC_VERSION = 'M10-AE-RUBRIC-V1';

export const ADVISOR_EVALUATION_CRITERIA_MAX = {
  cp1: 3,
  cp2: 3,
  cp3: 4,
  cp4: 4,
  cp5: 3,
  cp6: 3,
  total: 20,
} as const;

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

export interface AdvisorEvaluationSnapshot {
  status: AdvisorEvaluationStatus;
  version: number;
  groupId: string;
  academicCycleId: string;
  advisorId: string;
  rubricVersion: string;
  cp6Mark: number | null;
  returnReason: string | null;
  rosterSnapshot: AdvisorEvaluationRosterMember[] | null;
  students: Array<{
    studentId: string;
    cp1Mark: number | null;
    cp2Mark: number | null;
    cp3Mark: number | null;
    cp4Mark: number | null;
    cp5Mark: number | null;
  }>;
}

export interface AdvisorEvaluationHistoryEntryDto {
  id: string;
  evaluationId: string;
  action: AdvisorEvaluationHistoryAction;
  actorId: string;
  actorName: string;
  version: number;
  previousState: AdvisorEvaluationSnapshot | null;
  newState: AdvisorEvaluationSnapshot;
  reason: string | null;
  createdAt: string;
}

export interface AdvisorEvaluationSourceSnapshot {
  evaluationId: string;
  approvedVersion: number;
  rubricVersion: string;
  cp1Mark: number;
  cp2Mark: number;
  cp3Mark: number;
  cp4Mark: number;
  cp5Mark: number;
  cp6Mark: number;
  individualMark: number;
}

export interface SaveAdvisorEvaluationStudentInput {
  studentId: string;
  cp1Mark: number | null;
  cp2Mark: number | null;
  cp3Mark: number | null;
  cp4Mark: number | null;
  cp5Mark: number | null;
}

export interface SaveAdvisorEvaluationDraftInput {
  expectedVersion: number;
  cp6Mark: number | null;
  students: SaveAdvisorEvaluationStudentInput[];
}

export interface SubmitAdvisorEvaluationInput {
  expectedVersion: number;
}

export interface ApproveAdvisorEvaluationInput {
  expectedVersion: number;
}

export interface ReturnAdvisorEvaluationInput {
  expectedVersion: number;
  reason: string;
}

export interface ListAdvisorEvaluationsQuery {
  academicCycleId?: string | undefined;
  status?: AdvisorEvaluationStatus | undefined;
  groupId?: string | undefined;
  advisorId?: string | undefined;
  page: number;
  limit: number;
}
