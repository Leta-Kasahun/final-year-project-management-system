import {
  type Prisma,
  ResultHistoryAction,
  ResultStatus,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { AuditAction, AuditEntityType } from "../../../shared/enums/index.js";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import { GRADING_LIMITS } from "../constants/grading.constants.js";
import {
  finalResultInclude,
  toFinalResultRecord,
  toResultSnapshot,
  toSnapshotJson,
} from "../repository/prisma-result.mapper.js";
import type { FinalResultRecord, ResultSnapshot } from "../types/index.js";
import { calculateAdvisorIndividualMark } from "./advisor-evaluation-scoring.util.js";
import { calculateFinalGrade } from "./grade-calculation.service.js";
import type { ResultActorContext } from "./result-authorization.js";

export interface AdvisorCriteriaUpdate {
  cp1Mark?: number | undefined;
  cp2Mark?: number | undefined;
  cp3Mark?: number | undefined;
  cp4Mark?: number | undefined;
  cp5Mark?: number | undefined;
  cp6Mark?: number | undefined;
}

export interface AppealResultCorrectionInput {
  finalResultId: string;
  appealId: string;
  reason: string;
  documentationMark?: number | undefined;
  implementationMark?: number | undefined;
  proposalMark?: number | undefined;
  individualMark?: number | undefined;
  advisorCriteria?: AdvisorCriteriaUpdate | undefined;
}

export interface AppealResultCorrectionOutput {
  result: FinalResultRecord;
  historyEntryId: string;
  resultVersion: number;
  previousSnapshot: ResultSnapshot;
  newSnapshot: ResultSnapshot;
}

function assertFiniteInRange(
  value: number | undefined,
  max: number,
  label: string,
): void {
  if (value === undefined) return;
  if (!Number.isFinite(value) || value < GRADING_LIMITS.MIN_MARK || value > max) {
    throw new ValidationError(
      `${label} mark must be between ${GRADING_LIMITS.MIN_MARK} and ${max}`,
    );
  }
}

export async function applyAppealResultCorrection(
  input: AppealResultCorrectionInput,
  actor: ResultActorContext,
): Promise<AppealResultCorrectionOutput> {
  if (!actor || !actor.userId || !actor.role) {
    throw new UnauthorizedError("Authenticated actor context is required");
  }
  if (actor.role !== "DEPARTMENT_HEAD") {
    throw new ForbiddenError(
      "Only Department Heads are authorized to execute appeal-based result corrections in Module 10",
    );
  }
  if (!input.reason.trim()) {
    throw new ValidationError("A correction reason is required");
  }

  assertFiniteInRange(input.documentationMark, GRADING_LIMITS.DOCUMENTATION_MAX, "Documentation");
  assertFiniteInRange(input.implementationMark, GRADING_LIMITS.IMPLEMENTATION_MAX, "Implementation");
  assertFiniteInRange(input.proposalMark, GRADING_LIMITS.PROPOSAL_MAX, "Proposal");
  assertFiniteInRange(input.individualMark, GRADING_LIMITS.INDIVIDUAL_MAX, "Individual");

  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "FinalResult" WHERE id = ${input.finalResultId}::uuid FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new NotFoundError("Published result record not found");
    }

    const existingRow = await tx.finalResult.findUniqueOrThrow({
      where: { id: input.finalResultId },
      include: finalResultInclude,
    });

    if (existingRow.status !== ResultStatus.PUBLISHED) {
      throw new ConflictError("Only published results can receive appeal corrections");
    }

    const previousRecord = toFinalResultRecord(existingRow);
    const previousSnapshot = toResultSnapshot(previousRecord);

    const existingAdvisorSnap = (existingRow.advisorEvaluationSnapshot ?? null) as
      | Record<string, unknown>
      | null;

    let nextIndividual =
      input.individualMark ?? previousRecord.individualMark ?? 0;
    let nextAdvisorSnapshot: Prisma.InputJsonValue | undefined;

    if (input.advisorCriteria) {
      const merged = {
        cp1Mark: input.advisorCriteria.cp1Mark ?? Number(existingAdvisorSnap?.cp1Mark ?? 0),
        cp2Mark: input.advisorCriteria.cp2Mark ?? Number(existingAdvisorSnap?.cp2Mark ?? 0),
        cp3Mark: input.advisorCriteria.cp3Mark ?? Number(existingAdvisorSnap?.cp3Mark ?? 0),
        cp4Mark: input.advisorCriteria.cp4Mark ?? Number(existingAdvisorSnap?.cp4Mark ?? 0),
        cp5Mark: input.advisorCriteria.cp5Mark ?? Number(existingAdvisorSnap?.cp5Mark ?? 0),
        cp6Mark: input.advisorCriteria.cp6Mark ?? Number(existingAdvisorSnap?.cp6Mark ?? 0),
      };
      try {
        nextIndividual = calculateAdvisorIndividualMark(merged);
      } catch (err) {
        throw new ValidationError(
          err instanceof Error ? err.message : "Invalid advisor evaluation criteria marks",
        );
      }
      nextAdvisorSnapshot = {
        ...(existingAdvisorSnap ?? {}),
        ...merged,
        individualMark: nextIndividual,
        lastCorrectedByAppealId: input.appealId,
        lastCorrectedAt: new Date().toISOString(),
        originalSnapshotBeforeAppeal:
          existingAdvisorSnap?.originalSnapshotBeforeAppeal ?? existingAdvisorSnap ?? null,
      } as Prisma.InputJsonObject;
    }

    const calculated = calculateFinalGrade({
      documentation: input.documentationMark ?? previousRecord.documentationMark ?? 0,
      implementation: input.implementationMark ?? previousRecord.implementationMark ?? 0,
      proposal: input.proposalMark ?? previousRecord.proposalMark ?? 0,
      individual: nextIndividual,
    });

    const nextResultVersion = existingRow.resultVersion + 1;

    await tx.finalResult.update({
      where: { id: existingRow.id },
      data: {
        documentationMark: calculated.documentation,
        implementationMark: calculated.implementation,
        proposalMark: calculated.proposal,
        individualMark: calculated.individual,
        totalMark: calculated.total,
        version: { increment: 1 },
        resultVersion: nextResultVersion,
        ...(nextAdvisorSnapshot !== undefined
          ? { advisorEvaluationSnapshot: nextAdvisorSnapshot }
          : {}),
      },
    });

    const updatedRow = await tx.finalResult.findUniqueOrThrow({
      where: { id: existingRow.id },
      include: finalResultInclude,
    });
    const updatedRecord = toFinalResultRecord(updatedRow);
    const newSnapshot = toResultSnapshot(updatedRecord);

    const historyEntry = await tx.resultHistory.create({
      data: {
        resultId: updatedRecord.id,
        resultVersion: nextResultVersion,
        action: ResultHistoryAction.APPEAL_REVISED,
        actorId: actor.userId,
        reason: input.reason.trim(),
        previousState: toSnapshotJson(previousSnapshot),
        newState: toSnapshotJson(newSnapshot),
        version: updatedRecord.version,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId,
        action: AuditAction.RESULT_APPEAL_REVISED,
        entityType: AuditEntityType.FINAL_RESULT,
        entityId: updatedRecord.id,
        metadata: {
          appealId: input.appealId,
          resultVersion: nextResultVersion,
          historyEntryId: historyEntry.id,
          previousTotal: previousSnapshot.totalMark,
          newTotal: newSnapshot.totalMark,
          reason: input.reason.trim(),
        },
      },
    });

    return {
      result: updatedRecord,
      historyEntryId: historyEntry.id,
      resultVersion: nextResultVersion,
      previousSnapshot,
      newSnapshot,
    };
  });
}
