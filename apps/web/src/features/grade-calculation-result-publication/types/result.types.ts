import type { PaginationMetadata } from "@/shared/types";
import type { GradingComponentKey } from "./grading.types";

export type ResultStatus = "DRAFT" | "FINALIZED" | "PUBLISHED";

export interface GradeMarks {
  documentationMark: number | null;
  implementationMark: number | null;
  proposalMark: number | null;
  individualMark: number | null;
  totalMark: number | null;
}

export interface ResultSnapshot extends GradeMarks {
  status: ResultStatus;
  version: number;
}

// The list, detail, and write endpoints return the same record shape.
export interface ResultRecord extends ResultSnapshot {
  id: string;
  gradeId: string;
  defenseRecordId: string;
  academicCycleId: string;
  groupId: string;
  approvedTitleId: string | null;
  projectTitle: string | null;
  studentProfileId: string;
  studentUserId: string;
  universityStudentId: string | null;
  studentName: string;
  sourceGradeVersion: number;
  finalizedById: string | null;
  finalizedAt: string | null;
  publishedById: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinalizationReadiness {
  isReady: boolean;
  missingComponents: GradingComponentKey[];
  invalidComponents: Partial<Record<GradingComponentKey, string>>;
  invalidState: string | null;
  blockingReasons: string[];
  calculatedTotal: number | null;
}

export type ResultHistoryAction =
  | "CREATED"
  | "DRAFT_UPDATED"
  | "FINALIZED"
  | "PUBLISHED"
  | "APPEAL_REVISED";

export interface ResultHistoryEntry {
  id: string;
  resultId: string;
  action: ResultHistoryAction;
  actorId: string;
  previousState: ResultSnapshot | null;
  newState: ResultSnapshot;
  version: number;
  createdAt: string;
}

export interface ResultPage<T> extends PaginationMetadata {
  items: T[];
}

export interface ResultPaginationParams {
  page: number;
  limit: number;
}

export interface ResultFilters extends ResultPaginationParams {
  search?: string;
  status?: ResultStatus;
  academicCycleId?: string;
  useActiveCycle?: boolean;
  groupId?: string;
}

export interface AcademicCycleSummary {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  createdAt?: string;
  isActive: boolean;
}

export interface AcademicCycleResolutionSummary {
  activeCycle: AcademicCycleSummary | null;
  selectedCycle: AcademicCycleSummary | null;
  resolutionMode: "explicit" | "active_date_range" | "none";
  hasMultipleActiveCycles: boolean;
  matchingActiveCycleCount: number;
  cycles: AcademicCycleSummary[];
}

export interface FinalizeResultPayload {
  expectedVersion: number;
}

export interface PublishResultPayload {
  expectedVersion: number;
}

export interface PublishBatchItemPayload {
  resultId: string;
  expectedVersion: number;
}

export interface PublishBatchPayload {
  defenseRecordId?: string;
  groupId?: string;
  items: PublishBatchItemPayload[];
}

export interface PublishBatchSummary {
  mode: "ATOMIC";
  publishedCount: number;
  scope: {
    defenseRecordId?: string;
    groupId?: string;
  };
  items: ResultRecord[];
}

export interface IndividualMarkPayload extends FinalizeResultPayload {
  individualMark: number;
}

export interface IngestResultsPayload {
  academicCycleId?: string;
  groupId?: string;
  defenseRecordId?: string;
}

export type IngestionOutcomeStatus =
  | "CREATED"
  | "ALREADY_EXISTS"
  | "SKIPPED"
  | "FAILED";

export interface ResultIngestionItemSummary {
  gradeId: string;
  defenseRecordId: string;
  studentProfileId: string;
  studentUserId: string;
  status: IngestionOutcomeStatus;
  resultId: string | null;
  reason: string | null;
}

export interface ResultIngestionSummary {
  scanned: number;
  eligible: number;
  created: number;
  alreadyExists: number;
  skipped: number;
  failed: number;
  items: ResultIngestionItemSummary[];
}

export interface StudentAdvisorEvaluationBreakdown {
  cp1Mark: number;
  cp2Mark: number;
  cp3Mark: number;
  cp4Mark: number;
  cp5Mark: number;
  cp6Mark: number;
  individualMark: number;
}

export interface StudentPublishedResultRecord extends GradeMarks {
  id: string;
  academicCycleName: string;
  academicCycleStartDate: string | null;
  academicCycleEndDate: string | null;
  groupName: string;
  projectTitle: string | null;
  universityStudentId: string | null;
  studentName: string;
  status: "PUBLISHED";
  publishedAt: string | null;
  advisorEvaluationBreakdown?: StudentAdvisorEvaluationBreakdown | null;
}

export interface ResultResponse<T> {
  success: true;
  message?: string;
  data: T;
}
