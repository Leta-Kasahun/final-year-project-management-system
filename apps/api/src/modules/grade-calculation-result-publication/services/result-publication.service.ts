import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import { emitDomainEvent } from "../../../shared/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import {
  RESULT_STATUS,
  type FinalResultRecord,
  type PublishBatchRequest,
  type PublishBatchSummary,
} from "../types/index.js";
import {
  assertActorContext,
  assertCanPublishResults,
  type ResultActorContext,
} from "./result-authorization.js";

export interface PublishResultRequest {
  resultId: string;
  expectedVersion: number;
}

/**
 * Publishes a FINALIZED result (UD-M10-07: DEPARTMENT_HEAD only).
 * Publication succeeds independently of deferred Module 11 notifications.
 */
export async function publishResult(
  input: PublishResultRequest,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<FinalResultRecord> {
  assertActorContext(actor);
  assertCanPublishResults(actor);

  const existing = await repo.findById(input.resultId);
  if (!existing) {
    throw new NotFoundError("Result record not found");
  }

  if (existing.status === RESULT_STATUS.DRAFT) {
    throw new ConflictError("Only finalized results can be published");
  }

  if (existing.status === RESULT_STATUS.PUBLISHED) {
    throw new ConflictError("Result is already published");
  }

  const published = await repo.publishResultAtomically({
    resultId: existing.id,
    expectedVersion: input.expectedVersion,
    actorId: actor.userId,
  });

  emitDomainEvent("results:published", {
    groupId: published.groupId,
    studentUserIds: [published.studentUserId],
  });
  return published;
}

/**
 * Atomically (all-or-nothing) publishes finalized results within a defense or group scope.
 */
export async function publishBatchResults(
  input: PublishBatchRequest,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<PublishBatchSummary> {
  assertActorContext(actor);
  assertCanPublishResults(actor);

  if (input.defenseRecordId === undefined && input.groupId === undefined) {
    throw new ValidationError(
      "Provide defenseRecordId or groupId to define batch publication scope",
    );
  }
  if (input.items.length === 0) {
    throw new ValidationError("Select at least one finalized result to publish");
  }

  if (input.defenseRecordId !== undefined) {
    const defenseExists = await repo.doesDefenseRecordExist(input.defenseRecordId);
    if (!defenseExists) {
      throw new NotFoundError("Defense record not found");
    }
  }
  if (input.groupId !== undefined) {
    const groupExists = await repo.doesProjectGroupExist(input.groupId);
    if (!groupExists) {
      throw new NotFoundError("Project group not found");
    }
  }

  const summary = await repo.publishBatchAtomically({
    ...(input.defenseRecordId !== undefined
      ? { defenseRecordId: input.defenseRecordId }
      : {}),
    ...(input.groupId !== undefined ? { groupId: input.groupId } : {}),
    items: input.items,
    actorId: actor.userId,
  });

  const usersByGroup = new Map<string, string[]>();
  for (const item of summary.items) {
    const list = usersByGroup.get(item.groupId) ?? [];
    list.push(item.studentUserId);
    usersByGroup.set(item.groupId, list);
  }
  for (const [groupId, studentUserIds] of usersByGroup) {
    emitDomainEvent("results:published", { groupId, studentUserIds });
  }
  return summary;
}

