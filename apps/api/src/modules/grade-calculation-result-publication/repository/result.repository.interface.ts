import type {
  AcademicCycleMetadata,
  FinalResultRecord,
  PaginatedResult,
  PublishBatchItemRequest,
  PublishBatchScope,
  PublishBatchSummary,
  ResultFilterOptions,
  ResultHistoryRecord,
  StudentPaginationParams,
  StudentPublishedResultRecord,
  UpstreamFilterOptions,
  UpstreamGradingRecord,
} from "../types/index.js";

export interface CreateDraftResultInput {
  id: string;
  upstream: UpstreamGradingRecord;
  actorId: string;
  reason?: string | undefined;
}

export interface UpdateDraftIndividualMarkInput {
  resultId: string;
  expectedVersion: number;
  individualMark: number;
  actorId: string;
}

export interface FinalizeResultInput {
  resultId: string;
  expectedVersion: number;
  documentationMark: number;
  implementationMark: number;
  proposalMark: number;
  individualMark: number;
  totalMark: number;
  actorId: string;
  advisorEvaluationSource?:
    | import("../types/advisor-evaluation.types.js").AdvisorEvaluationSourceSnapshot
    | undefined;
}

export interface PublishResultInput {
  resultId: string;
  expectedVersion: number;
  actorId: string;
}

export interface PublishBatchRepoInput extends PublishBatchScope {
  items: PublishBatchItemRequest[];
  actorId: string;
}

export interface IResultRepository {
  readonly isMockRepository?: boolean;
  findById(id: string): Promise<FinalResultRecord | null>;
  findByGradeId(gradeId: string): Promise<FinalResultRecord | null>;
  findAllByDefenseRecordId(
    defenseRecordId: string,
  ): Promise<FinalResultRecord[]>;
  findByDefenseAndStudentProfile(
    defenseRecordId: string,
    studentProfileId: string,
  ): Promise<FinalResultRecord | null>;
  listResults(
    filters: ResultFilterOptions,
  ): Promise<PaginatedResult<FinalResultRecord>>;
  listAcademicCycles(): Promise<AcademicCycleMetadata[]>;
  listPublishedResultsForStudent(
    studentUserId: string,
    pagination: StudentPaginationParams,
  ): Promise<PaginatedResult<StudentPublishedResultRecord>>;
  doesDefenseRecordExist(defenseRecordId: string): Promise<boolean>;
  doesProjectGroupExist(groupId: string): Promise<boolean>;
  findUpstreamGradingRecordByGradeId(
    gradeId: string,
  ): Promise<UpstreamGradingRecord | null>;
  listUpstreamGradingRecordsByDefenseId(
    defenseRecordId: string,
  ): Promise<UpstreamGradingRecord[]>;
  listUpstreamGradingRecords(
    filters: UpstreamFilterOptions,
  ): Promise<UpstreamGradingRecord[]>;
  isExaminerAssigned(
    examinerId: string,
    defenseRecordId: string,
  ): Promise<boolean>;
  createDraftResult(input: CreateDraftResultInput): Promise<FinalResultRecord>;
  updateDraftIndividualMark(
    input: UpdateDraftIndividualMarkInput,
  ): Promise<FinalResultRecord>;
  finalizeResultAtomically(
    input: FinalizeResultInput,
  ): Promise<FinalResultRecord>;
  publishResultAtomically(input: PublishResultInput): Promise<FinalResultRecord>;
  publishBatchAtomically(
    input: PublishBatchRepoInput,
  ): Promise<PublishBatchSummary>;
  findHistoryByResultId(resultId: string): Promise<ResultHistoryRecord[]>;
}
