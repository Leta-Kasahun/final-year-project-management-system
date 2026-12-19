import { randomUUID } from "node:crypto";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import {
  createMockFixtures,
  type MockFixtureBundle,
} from "../mocks/result.fixtures.js";
import {
  RESULT_HISTORY_ACTION,
  RESULT_STATUS,
  type AcademicCycleMetadata,
  type ExaminerAssignmentScope,
  type FinalResultRecord,
  type IExaminerAssignmentReader,
  type PaginatedResult,
  type PublishBatchSummary,
  type ResultFilterOptions,
  type ResultHistoryRecord,
  type ResultSnapshot,
  type StudentPaginationParams,
  type StudentPublishedResultRecord,
  type UpstreamExaminerAssignment,
  type UpstreamFilterOptions,
  type UpstreamGradingRecord,
} from "../types/index.js";
import type {
  CreateDraftResultInput,
  FinalizeResultInput,
  IResultRepository,
  PublishBatchRepoInput,
  PublishResultInput,
  UpdateDraftIndividualMarkInput,
} from "./result.repository.interface.js";

function toSnapshot(record: FinalResultRecord): ResultSnapshot {
  return {
    documentationMark: record.documentationMark,
    implementationMark: record.implementationMark,
    proposalMark: record.proposalMark,
    individualMark: record.individualMark,
    totalMark: record.totalMark,
    status: record.status,
    version: record.version,
  };
}

/**
 * Development-only in-memory repository implementing IResultRepository
 * and IExaminerAssignmentReader.
 * Limitation: Data resets when the process or repository instance restarts.
 */
export class MockResultRepository
  implements IResultRepository, IExaminerAssignmentReader
{
  readonly isMockRepository = true;
  private readonly academicCycles: AcademicCycleMetadata[];
  private readonly upstreamRecords: UpstreamGradingRecord[];
  private readonly examinerAssignments: UpstreamExaminerAssignment[];
  private readonly results: FinalResultRecord[];
  private readonly history: ResultHistoryRecord[];

  constructor(fixtures: MockFixtureBundle = createMockFixtures()) {
    this.academicCycles = structuredClone(fixtures.academicCycles ?? []);
    this.upstreamRecords = structuredClone(fixtures.upstreamRecords);
    this.examinerAssignments = structuredClone(fixtures.examinerAssignments);
    this.results = structuredClone(fixtures.results);
    this.history = structuredClone(fixtures.history);
  }

  async findById(id: string): Promise<FinalResultRecord | null> {
    const found = this.results.find((r) => r.id === id);
    return found ? structuredClone(found) : null;
  }

  async findByGradeId(gradeId: string): Promise<FinalResultRecord | null> {
    const found = this.results.find((r) => r.gradeId === gradeId);
    return found ? structuredClone(found) : null;
  }

  async findAllByDefenseRecordId(
    defenseRecordId: string,
  ): Promise<FinalResultRecord[]> {
    const matches = this.results.filter(
      (r) => r.defenseRecordId === defenseRecordId,
    );
    return structuredClone(matches);
  }

  async findByDefenseAndStudentProfile(
    defenseRecordId: string,
    studentProfileId: string,
  ): Promise<FinalResultRecord | null> {
    const found = this.results.find(
      (r) =>
        r.defenseRecordId === defenseRecordId &&
        r.studentProfileId === studentProfileId,
    );
    return found ? structuredClone(found) : null;
  }

  async listResults(
    filters: ResultFilterOptions,
  ): Promise<PaginatedResult<FinalResultRecord>> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.max(1, filters.limit ?? 20);
    const searchLower = filters.search?.trim().toLowerCase();

    const filtered = this.results
      .filter((r) => {
        if (filters.status && r.status !== filters.status) return false;
        if (
          filters.academicCycleId &&
          r.academicCycleId !== filters.academicCycleId
        ) {
          return false;
        }
        if (filters.groupId && r.groupId !== filters.groupId) return false;
        if (filters.examinerId) {
          const assigned = this.examinerAssignments.some(
            (a) =>
              a.examinerId === filters.examinerId &&
              a.defenseRecordId === r.defenseRecordId &&
              a.isAssigned,
          );
          if (!assigned) return false;
        }
        if (searchLower) {
          const matchesName = r.studentName.toLowerCase().includes(searchLower);
          const matchesUniversityId = (r.universityStudentId ?? "")
            .toLowerCase()
            .includes(searchLower);
          const matchesProjectTitle = (r.projectTitle ?? "")
            .toLowerCase()
            .includes(searchLower);
          const matchesGroupId = r.groupId.toLowerCase().includes(searchLower);
          if (
            !matchesName &&
            !matchesUniversityId &&
            !matchesProjectTitle &&
            !matchesGroupId
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const timeCmp = a.createdAt.localeCompare(b.createdAt);
        return timeCmp !== 0 ? timeCmp : a.id.localeCompare(b.id);
      });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const items = structuredClone(filtered.slice(start, start + limit));

    return { items, total, page, limit, totalPages };
  }

  async listAcademicCycles(): Promise<AcademicCycleMetadata[]> {
    return structuredClone(
      [...this.academicCycles].sort((a, b) => {
        const startDiff = Date.parse(b.startDate) - Date.parse(a.startDate);
        if (Number.isFinite(startDiff) && startDiff !== 0) return startDiff;
        const createdA = a.createdAt ? Date.parse(a.createdAt) : Number.NaN;
        const createdB = b.createdAt ? Date.parse(b.createdAt) : Number.NaN;
        if (Number.isFinite(createdA) && Number.isFinite(createdB) && createdB !== createdA) {
          return createdB - createdA;
        }
        return a.id.localeCompare(b.id);
      }),
    );
  }

  async listPublishedResultsForStudent(
    studentUserId: string,
    pagination: StudentPaginationParams,
  ): Promise<PaginatedResult<StudentPublishedResultRecord>> {
    const page = Math.max(1, pagination.page);
    const limit = Math.max(1, pagination.limit);

    const published = this.results
      .filter(
        (r) =>
          r.studentUserId === studentUserId &&
          r.status === RESULT_STATUS.PUBLISHED,
      )
      .sort((a, b) => {
        const pubCmp = (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");
        if (pubCmp !== 0) return pubCmp;
        const createdCmp = b.createdAt.localeCompare(a.createdAt);
        return createdCmp !== 0 ? createdCmp : a.id.localeCompare(b.id);
      })
      .map((r): StudentPublishedResultRecord => ({
        id: r.id,
        academicCycleName: r.academicCycleId,
        academicCycleStartDate: null,
        academicCycleEndDate: null,
        groupName: r.groupId,
        projectTitle: r.projectTitle,
        universityStudentId: r.universityStudentId,
        studentName: r.studentName,
        documentationMark: r.documentationMark,
        implementationMark: r.implementationMark,
        proposalMark: r.proposalMark,
        individualMark: r.individualMark,
        totalMark: r.totalMark,
        status: RESULT_STATUS.PUBLISHED,
        publishedAt: r.publishedAt,
      }));

    const total = published.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const items = structuredClone(published.slice(start, start + limit));

    return { items, total, page, limit, totalPages };
  }

  async doesDefenseRecordExist(defenseRecordId: string): Promise<boolean> {
    return (
      this.results.some((r) => r.defenseRecordId === defenseRecordId) ||
      this.upstreamRecords.some(
        (u) => u.defenseRecordId === defenseRecordId,
      ) ||
      this.examinerAssignments.some(
        (a) => a.defenseRecordId === defenseRecordId,
      )
    );
  }

  async doesProjectGroupExist(groupId: string): Promise<boolean> {
    return (
      this.results.some((r) => r.groupId === groupId) ||
      this.upstreamRecords.some((u) => u.groupId === groupId)
    );
  }

  async findUpstreamGradingRecordByGradeId(
    gradeId: string,
  ): Promise<UpstreamGradingRecord | null> {
    const found = this.upstreamRecords.find((u) => u.gradeId === gradeId);
    return found ? structuredClone(found) : null;
  }

  async listUpstreamGradingRecordsByDefenseId(
    defenseRecordId: string,
  ): Promise<UpstreamGradingRecord[]> {
    const matches = this.upstreamRecords.filter(
      (u) => u.defenseRecordId === defenseRecordId,
    );
    return structuredClone(matches);
  }

  async listUpstreamGradingRecords(
    filters: UpstreamFilterOptions,
  ): Promise<UpstreamGradingRecord[]> {
    const matches = this.upstreamRecords.filter((u) => {
      if (
        filters.defenseRecordId &&
        u.defenseRecordId !== filters.defenseRecordId
      ) {
        return false;
      }
      if (
        filters.academicCycleId &&
        u.academicCycleId !== filters.academicCycleId
      ) {
        return false;
      }
      if (filters.groupId && u.groupId !== filters.groupId) {
        return false;
      }
      if (filters.examinerId) {
        const assigned = this.examinerAssignments.some(
          (a) =>
            a.examinerId === filters.examinerId &&
            a.defenseRecordId === u.defenseRecordId &&
            a.isAssigned,
        );
        if (!assigned) return false;
      }
      return true;
    });
    return structuredClone(matches);
  }

  async isExaminerAssigned(
    examinerId: string,
    defenseRecordId: string,
  ): Promise<boolean> {
    return this.examinerAssignments.some(
      (a) =>
        a.examinerId === examinerId &&
        a.defenseRecordId === defenseRecordId &&
        a.isAssigned,
    );
  }

  async isExaminerAssignedToDefense(
    examinerUserId: string,
    defenseRecordId: string,
  ): Promise<boolean> {
    return this.isExaminerAssigned(examinerUserId, defenseRecordId);
  }

  async getExaminerAssignmentScope(
    examinerUserId: string,
    defenseRecordId: string,
  ): Promise<ExaminerAssignmentScope | null> {
    const viaAssignment = await this.isExaminerAssigned(
      examinerUserId,
      defenseRecordId,
    );
    const viaGrade = this.upstreamRecords.some(
      (u) =>
        u.defenseRecordId === defenseRecordId &&
        u.examinerId === examinerUserId,
    );

    if (!viaAssignment && !viaGrade) {
      return null;
    }

    return {
      examinerUserId,
      defenseRecordId,
      assignedViaDefense: viaAssignment,
      assignedViaGrade: viaGrade,
      isAssigned: viaAssignment || viaGrade,
    };
  }

  async listAssignedDefenseIds(examinerUserId: string): Promise<string[]> {
    return this.examinerAssignments
      .filter((a) => a.examinerId === examinerUserId && a.isAssigned)
      .map((a) => a.defenseRecordId);
  }

  async createDraftResult(
    input: CreateDraftResultInput,
  ): Promise<FinalResultRecord> {
    const duplicate = this.results.some(
      (r) =>
        r.gradeId === input.upstream.gradeId ||
        (r.defenseRecordId === input.upstream.defenseRecordId &&
          r.studentProfileId === input.upstream.studentProfileId) ||
        (r.studentProfileId === input.upstream.studentProfileId &&
          r.academicCycleId === input.upstream.academicCycleId),
    );
    if (duplicate) {
      throw new ConflictError(
        "A result record already exists for this grade, defense student, or student cycle",
      );
    }

    const now = new Date().toISOString();
    const created: FinalResultRecord = {
      id: input.id,
      gradeId: input.upstream.gradeId,
      defenseRecordId: input.upstream.defenseRecordId,
      academicCycleId: input.upstream.academicCycleId,
      groupId: input.upstream.groupId,
      approvedTitleId: input.upstream.approvedTitleId,
      projectTitle: input.upstream.projectTitle,
      studentProfileId: input.upstream.studentProfileId,
      studentUserId: input.upstream.studentUserId,
      universityStudentId: input.upstream.universityStudentId,
      studentName: input.upstream.studentName,
      sourceGradeVersion: input.upstream.gradeVersion,
      documentationMark: input.upstream.documentationMark,
      implementationMark: input.upstream.implementationMark,
      proposalMark: input.upstream.proposalMark,
      individualMark: input.upstream.individualMark,
      totalMark: null,
      status: RESULT_STATUS.DRAFT,
      version: 1,
      finalizedById: null,
      finalizedAt: null,
      publishedById: null,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    this.results.push(created);
    this.history.push({
      id: `hist-${randomUUID()}`,
      resultId: created.id,
      action: RESULT_HISTORY_ACTION.CREATED,
      actorId: input.actorId,
      previousState: null,
      newState: toSnapshot(created),
      version: created.version,
      createdAt: now,
    });

    return structuredClone(created);
  }

  async updateDraftIndividualMark(
    input: UpdateDraftIndividualMarkInput,
  ): Promise<FinalResultRecord> {
    const index = this.results.findIndex((r) => r.id === input.resultId);
    const existing = this.results[index];
    if (!existing) {
      throw new NotFoundError("Result record not found");
    }
    if (existing.status !== RESULT_STATUS.DRAFT) {
      throw new ConflictError("Cannot modify a finalized or published result");
    }
    if (existing.version !== input.expectedVersion) {
      throw new ConflictError("Result version conflict; please refresh");
    }

    const previousState = toSnapshot(existing);
    const now = new Date().toISOString();
    const updated: FinalResultRecord = {
      ...existing,
      individualMark: input.individualMark,
      version: existing.version + 1,
      updatedAt: now,
    };

    this.results[index] = updated;
    this.history.push({
      id: `hist-${randomUUID()}`,
      resultId: updated.id,
      action: RESULT_HISTORY_ACTION.DRAFT_UPDATED,
      actorId: input.actorId,
      previousState,
      newState: toSnapshot(updated),
      version: updated.version,
      createdAt: now,
    });

    return structuredClone(updated);
  }

  async finalizeResultAtomically(
    input: FinalizeResultInput,
  ): Promise<FinalResultRecord> {
    const index = this.results.findIndex((r) => r.id === input.resultId);
    const existing = this.results[index];
    if (!existing) {
      throw new NotFoundError("Result record not found");
    }
    if (existing.status !== RESULT_STATUS.DRAFT) {
      throw new ConflictError("Result is already finalized or published");
    }
    if (existing.version !== input.expectedVersion) {
      throw new ConflictError("Result version conflict; please refresh");
    }

    const previousState = toSnapshot(existing);
    const now = new Date().toISOString();
    const finalized: FinalResultRecord = {
      ...existing,
      documentationMark: input.documentationMark,
      implementationMark: input.implementationMark,
      proposalMark: input.proposalMark,
      individualMark: input.individualMark,
      totalMark: input.totalMark,
      status: RESULT_STATUS.FINALIZED,
      version: existing.version + 1,
      finalizedById: input.actorId,
      finalizedAt: now,
      updatedAt: now,
    };

    this.results[index] = finalized;
    this.history.push({
      id: `hist-${randomUUID()}`,
      resultId: finalized.id,
      action: RESULT_HISTORY_ACTION.FINALIZED,
      actorId: input.actorId,
      previousState,
      newState: toSnapshot(finalized),
      version: finalized.version,
      createdAt: now,
    });

    return structuredClone(finalized);
  }

  async publishResultAtomically(
    input: PublishResultInput,
  ): Promise<FinalResultRecord> {
    const index = this.results.findIndex((r) => r.id === input.resultId);
    const existing = this.results[index];
    if (!existing) {
      throw new NotFoundError("Result record not found");
    }
    if (existing.status === RESULT_STATUS.DRAFT) {
      throw new ConflictError("Only finalized results can be published");
    }
    if (existing.status === RESULT_STATUS.PUBLISHED) {
      throw new ConflictError("Result is already published");
    }
    if (existing.version !== input.expectedVersion) {
      throw new ConflictError("Result version conflict; please refresh");
    }

    const previousState = toSnapshot(existing);
    const now = new Date().toISOString();
    const published: FinalResultRecord = {
      ...existing,
      status: RESULT_STATUS.PUBLISHED,
      version: existing.version + 1,
      publishedById: input.actorId,
      publishedAt: now,
      updatedAt: now,
    };

    this.results[index] = published;
    this.history.push({
      id: `hist-${randomUUID()}`,
      resultId: published.id,
      action: RESULT_HISTORY_ACTION.PUBLISHED,
      actorId: input.actorId,
      previousState,
      newState: toSnapshot(published),
      version: published.version,
      createdAt: now,
    });

    return structuredClone(published);
  }

  async publishBatchAtomically(
    input: PublishBatchRepoInput,
  ): Promise<PublishBatchSummary> {
    if (input.items.length === 0) {
      throw new ValidationError("Select at least one finalized result to publish");
    }

    const sortedItems = [...input.items].sort((a, b) =>
      a.resultId.localeCompare(b.resultId),
    );
    const seen = new Set<string>();
    const staged: Array<{
      index: number;
      existing: FinalResultRecord;
      expectedVersion: number;
    }> = [];

    for (const item of sortedItems) {
      if (seen.has(item.resultId)) {
        throw new ValidationError(
          "Duplicate resultId entries are not allowed in a batch",
        );
      }
      seen.add(item.resultId);

      const index = this.results.findIndex((r) => r.id === item.resultId);
      const existing = this.results[index];
      if (!existing) {
        throw new NotFoundError("Result record not found");
      }
      if (
        (input.defenseRecordId !== undefined &&
          existing.defenseRecordId !== input.defenseRecordId) ||
        (input.groupId !== undefined && existing.groupId !== input.groupId)
      ) {
        throw new ValidationError(
          "Selected result does not belong to the specified defense or group scope",
        );
      }
      if (existing.status === RESULT_STATUS.DRAFT) {
        throw new ConflictError("Only finalized results can be published");
      }
      if (existing.status === RESULT_STATUS.PUBLISHED) {
        throw new ConflictError("Result is already published");
      }
      if (existing.version !== item.expectedVersion) {
        throw new ConflictError("Result version conflict; please refresh");
      }

      staged.push({ index, existing, expectedVersion: item.expectedVersion });
    }

    const now = new Date().toISOString();
    const publishedItems: FinalResultRecord[] = [];
    for (const entry of staged) {
      const previousState = toSnapshot(entry.existing);
      const published: FinalResultRecord = {
        ...entry.existing,
        status: RESULT_STATUS.PUBLISHED,
        version: entry.expectedVersion + 1,
        publishedById: input.actorId,
        publishedAt: now,
        updatedAt: now,
      };
      this.results[entry.index] = published;
      this.history.push({
        id: `hist-${randomUUID()}`,
        resultId: published.id,
        action: RESULT_HISTORY_ACTION.PUBLISHED,
        actorId: input.actorId,
        previousState,
        newState: toSnapshot(published),
        version: published.version,
        createdAt: now,
      });
      publishedItems.push(structuredClone(published));
    }

    return {
      mode: "ATOMIC",
      publishedCount: publishedItems.length,
      scope: {
        ...(input.defenseRecordId !== undefined
          ? { defenseRecordId: input.defenseRecordId }
          : {}),
        ...(input.groupId !== undefined ? { groupId: input.groupId } : {}),
      },
      items: publishedItems,
    };
  }

  async findHistoryByResultId(
    resultId: string,
  ): Promise<ResultHistoryRecord[]> {
    const entries = this.history
      .filter((h) => h.resultId === resultId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return structuredClone(entries);
  }
}
