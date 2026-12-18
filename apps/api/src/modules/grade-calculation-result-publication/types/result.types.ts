export const RESULT_STATUS = {
  DRAFT: "DRAFT",
  FINALIZED: "FINALIZED",
  PUBLISHED: "PUBLISHED",
} as const;

export type ResultStatus = (typeof RESULT_STATUS)[keyof typeof RESULT_STATUS];

export const RESULT_HISTORY_ACTION = {
  CREATED: "CREATED",
  DRAFT_UPDATED: "DRAFT_UPDATED",
  FINALIZED: "FINALIZED",
  PUBLISHED: "PUBLISHED",
} as const;

export type ResultHistoryAction =
  (typeof RESULT_HISTORY_ACTION)[keyof typeof RESULT_HISTORY_ACTION];

export interface DraftGradeComponents {
  documentationMark: number | null;
  implementationMark: number | null;
  proposalMark: number | null;
  individualMark: number | null;
}

export interface FinalResultRecord extends DraftGradeComponents {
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
  totalMark: number | null;
  status: ResultStatus;
  version: number;
  finalizedById: string | null;
  finalizedAt: string | null;
  publishedById: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResultSnapshot {
  documentationMark: number | null;
  implementationMark: number | null;
  proposalMark: number | null;
  individualMark: number | null;
  totalMark: number | null;
  status: ResultStatus;
  version: number;
}

export interface ResultHistoryRecord {
  id: string;
  resultId: string;
  action: ResultHistoryAction;
  actorId: string;
  previousState: ResultSnapshot | null;
  newState: ResultSnapshot;
  version: number;
  createdAt: string;
}

export interface ResultFilterOptions {
  status?: ResultStatus | undefined;
  academicCycleId?: string | undefined;
  useActiveCycle?: boolean | undefined;
  groupId?: string | undefined;
  search?: string | undefined;
  examinerId?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export interface AcademicCycleMetadata {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  createdAt?: string | undefined;
}

export type AcademicCycleResolutionMode =
  | "explicit"
  | "active_date_range"
  | "none";

export interface AcademicCycleSummary extends AcademicCycleMetadata {
  isActive: boolean;
}

export interface AcademicCycleResolutionSummary {
  activeCycle: AcademicCycleSummary | null;
  selectedCycle: AcademicCycleSummary | null;
  resolutionMode: AcademicCycleResolutionMode;
  hasMultipleActiveCycles: boolean;
  matchingActiveCycleCount: number;
  cycles: AcademicCycleSummary[];
}

export interface UpstreamFilterOptions {
  academicCycleId?: string | undefined;
  groupId?: string | undefined;
  defenseRecordId?: string | undefined;
  examinerId?: string | undefined;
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

export interface IngestResultsInput {
  academicCycleId?: string | undefined;
  groupId?: string | undefined;
  defenseRecordId?: string | undefined;
}

export interface StudentPaginationParams {
  page: number;
  limit: number;
}

export interface StudentPublishedResultRecord extends DraftGradeComponents {
  id: string;
  academicCycleName: string;
  academicCycleStartDate: string | null;
  academicCycleEndDate: string | null;
  groupName: string;
  projectTitle: string | null;
  universityStudentId: string | null;
  studentName: string;
  totalMark: number | null;
  status: typeof RESULT_STATUS.PUBLISHED;
  publishedAt: string | null;
  advisorEvaluationBreakdown?: {
    cp1Mark: number;
    cp2Mark: number;
    cp3Mark: number;
    cp4Mark: number;
    cp5Mark: number;
    cp6Mark: number;
    individualMark: number;
  } | null;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PublishBatchScope {
  defenseRecordId?: string | undefined;
  groupId?: string | undefined;
}

export interface PublishBatchItemRequest {
  resultId: string;
  expectedVersion: number;
}

export interface PublishBatchRequest extends PublishBatchScope {
  items: PublishBatchItemRequest[];
}

export interface PublishBatchSummary {
  mode: "ATOMIC";
  publishedCount: number;
  scope: PublishBatchScope;
  items: FinalResultRecord[];
}
