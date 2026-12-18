import {
  Prisma,
  ResultHistoryAction,
  ResultStatus,
} from "../../../generated/prisma/client.js";
import { AuditAction, AuditEntityType } from "../../../shared/enums/index.js";
import {
  ConflictError,
  NotFoundError,
} from "../../../shared/exceptions/index.js";
import type { FinalResultRecord } from "../types/index.js";
import {
  finalResultInclude,
  toFinalResultRecord,
  toResultSnapshot,
  toSnapshotJson,
} from "./prisma-result.mapper.js";

type FinalResultWithIncludes = Prisma.FinalResultGetPayload<{
  include: typeof finalResultInclude;
}>;

/**
 * Shared atomic publication transition inside an already-locked Prisma transaction.
 * Ensures identical state validation, version increment, ResultHistory, and AuditLog
 * semantics for both single-result and atomic batch publication.
 */
export async function publishLockedResultTx(
  tx: Prisma.TransactionClient,
  existingRow: FinalResultWithIncludes | undefined,
  expectedVersion: number,
  actorId: string,
  extraAuditMetadata: Record<string, unknown> = {},
): Promise<FinalResultRecord> {
  if (!existingRow) {
    throw new NotFoundError("Result record not found");
  }
  if (existingRow.status === ResultStatus.DRAFT) {
    throw new ConflictError("Only finalized results can be published");
  }
  if (existingRow.status === ResultStatus.PUBLISHED) {
    throw new ConflictError("Result is already published");
  }
  if (existingRow.version !== expectedVersion) {
    throw new ConflictError("Result version conflict; please refresh");
  }

  const previousState = toResultSnapshot(toFinalResultRecord(existingRow));
  const updatedCount = await tx.finalResult.updateMany({
    where: {
      id: existingRow.id,
      version: expectedVersion,
      status: ResultStatus.FINALIZED,
    },
    data: {
      status: ResultStatus.PUBLISHED,
      version: { increment: 1 },
      publishedById: actorId,
      publishedAt: new Date(),
    },
  });
  if (updatedCount.count === 0) {
    throw new ConflictError("Result version conflict; please refresh");
  }

  const publishedRow = await tx.finalResult.findUniqueOrThrow({
    where: { id: existingRow.id },
    include: finalResultInclude,
  });
  const published = toFinalResultRecord(publishedRow);

  await tx.resultHistory.create({
    data: {
      resultId: published.id,
      action: ResultHistoryAction.PUBLISHED,
      actorId,
      previousState: toSnapshotJson(previousState),
      newState: toSnapshotJson(toResultSnapshot(published)),
      version: published.version,
    },
  });

  await tx.auditLog.create({
    data: {
      actorId,
      action: AuditAction.RESULT_PUBLISHED,
      entityType: AuditEntityType.FINAL_RESULT,
      entityId: published.id,
      metadata: {
        gradeId: published.gradeId,
        defenseRecordId: published.defenseRecordId,
        totalMark: published.totalMark,
        version: published.version,
        ...extraAuditMetadata,
      },
    },
  });

  return published;
}
