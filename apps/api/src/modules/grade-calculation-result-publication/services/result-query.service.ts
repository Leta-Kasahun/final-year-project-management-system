import { NotFoundError } from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import type {
  FinalResultRecord,
  PaginatedResult,
  ResultFilterOptions,
  ResultHistoryRecord,
} from "../types/index.js";
import {
  assertActorContext,
  assertCanViewResult,
  type ResultActorContext,
} from "./result-authorization.js";

export async function listResults(
  filters: ResultFilterOptions,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<PaginatedResult<FinalResultRecord>> {
  assertActorContext(actor);

  const scopedFilters: ResultFilterOptions =
    actor.role === "EXAMINER_COMMITTEE"
      ? { ...filters, examinerId: actor.userId }
      : filters;

  return repo.listResults(scopedFilters);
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
