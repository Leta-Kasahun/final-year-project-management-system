import { NotFoundError } from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import type {
  FinalResultRecord,
  PaginatedResult,
  ResultFilterOptions,
  ResultHistoryRecord,
  StudentPaginationParams,
  StudentPublishedResultRecord,
} from "../types/index.js";
import { resolveAcademicCycleSelection } from "./academic-cycle-resolution.service.js";
import {
  assertActorContext,
  assertCanViewOwnPublishedResults,
  assertCanViewResult,
  type ResultActorContext,
} from "./result-authorization.js";

export async function listResults(
  filters: ResultFilterOptions,
  actor: ResultActorContext,
  repo: IResultRepository,
  now: Date = new Date(),
): Promise<PaginatedResult<FinalResultRecord>> {
  assertActorContext(actor);

  let resolvedAcademicCycleId = filters.academicCycleId;
  if (resolvedAcademicCycleId === undefined && filters.useActiveCycle) {
    const cycles = await repo.listAcademicCycles();
    const selection = resolveAcademicCycleSelection(cycles, { now });
    if (!selection.activeCycle) {
      const page = Math.max(1, filters.page ?? 1);
      const limit = Math.max(1, filters.limit ?? 20);
      return { items: [], total: 0, page, limit, totalPages: 1 };
    }
    resolvedAcademicCycleId = selection.activeCycle.id;
  }

  const scopedFilters: ResultFilterOptions = {
    ...filters,
    ...(resolvedAcademicCycleId !== undefined
      ? { academicCycleId: resolvedAcademicCycleId }
      : {}),
    ...(actor.role === "EXAMINER_COMMITTEE" ? { examinerId: actor.userId } : {}),
  };

  return repo.listResults(scopedFilters);
}

export async function getMyPublishedResults(
  actor: ResultActorContext,
  pagination: StudentPaginationParams,
  repo: IResultRepository,
): Promise<PaginatedResult<StudentPublishedResultRecord>> {
  assertActorContext(actor);
  assertCanViewOwnPublishedResults(actor);
  return repo.listPublishedResultsForStudent(actor.userId, pagination);
}

export async function getResultById(
  resultId: string,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<FinalResultRecord> {
  assertActorContext(actor);

  const result = await repo.findById(resultId);
  if (!result) {
    throw new NotFoundError("Result record not found");
  }

  await assertCanViewResult(actor, result, repo);
  return result;
}

export async function getResultHistory(
  resultId: string,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<ResultHistoryRecord[]> {
  assertActorContext(actor);

  const result = await repo.findById(resultId);
  if (!result) {
    throw new NotFoundError("Result record not found");
  }

  await assertCanViewResult(actor, result, repo);
  return repo.findHistoryByResultId(resultId);
}
