import type {
  AdvisorEvaluationDetailDto,
  AdvisorEvaluationHistoryEntryDto,
  AdvisorEvaluationRosterMember,
  AdvisorEvaluationSnapshot,
  AdvisorEvaluationSummaryDto,
  ListAdvisorEvaluationsQuery,
  SaveAdvisorEvaluationDraftInput,
} from '../types/advisor-evaluation.types.js';

export interface AdvisorProfileRecord {
  id: string;
  userId: string;
  departmentId: string;
  fullName: string;
}

export interface ActiveAdvisorAssignmentRecord {
  id: string;
  advisorId: string;
  groupId: string;
  startedAt: Date;
}

export interface GroupContextRecord {
  id: string;
  name: string;
  academicCycleId: string;
  academicCycleName: string;
  departmentId: string;
}

export interface DepartmentHeadProfileRecord {
  id: string;
  userId: string;
  departmentId: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface IAdvisorEvaluationRepository {
  findAdvisorProfileByUserId(userId: string): Promise<AdvisorProfileRecord | null>;
  findDepartmentHeadByUserId(userId: string): Promise<DepartmentHeadProfileRecord | null>;
  findActiveAdvisorAssignment(
    advisorId: string,
    groupId: string,
  ): Promise<ActiveAdvisorAssignmentRecord | null>;
  findGroupContext(groupId: string): Promise<GroupContextRecord | null>;
  findActiveGroupMembers(groupId: string): Promise<AdvisorEvaluationRosterMember[]>;

  listAssignedGroupsForAdvisor(
    advisorId: string,
    query: ListAdvisorEvaluationsQuery,
  ): Promise<PaginatedResult<AdvisorEvaluationSummaryDto>>;

  listEvaluationsForDepartment(
    departmentId: string,
    query: ListAdvisorEvaluationsQuery,
  ): Promise<PaginatedResult<AdvisorEvaluationSummaryDto>>;

  findEvaluationDetailByGroupAndCycle(
    groupId: string,
    academicCycleId: string,
  ): Promise<AdvisorEvaluationDetailDto | null>;

  upsertDraftEvaluation(params: {
    groupId: string;
    academicCycleId: string;
    advisorId: string;
    advisorAssignmentId: string;
    actorUserId: string;
    input: SaveAdvisorEvaluationDraftInput;
    previousSnapshot: AdvisorEvaluationSnapshot | null;
  }): Promise<AdvisorEvaluationDetailDto>;

  submitEvaluation(params: {
    evaluationId: string;
    expectedVersion: number;
    actorUserId: string;
    rosterSnapshot: AdvisorEvaluationRosterMember[];
    isResubmission: boolean;
  }): Promise<AdvisorEvaluationDetailDto>;

  approveEvaluation(params: {
    evaluationId: string;
    expectedVersion: number;
    actorUserId: string;
  }): Promise<AdvisorEvaluationDetailDto>;

  returnEvaluation(params: {
    evaluationId: string;
    expectedVersion: number;
    actorUserId: string;
    reason: string;
  }): Promise<AdvisorEvaluationDetailDto>;

  listEvaluationHistory(
    evaluationId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<AdvisorEvaluationHistoryEntryDto>>;
}
