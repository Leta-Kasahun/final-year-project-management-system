import { z } from "zod";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import { GRADING_LIMITS } from "../constants/grading.constants.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import { RESULT_STATUS, type FinalResultRecord } from "../types/index.js";
import { isCurrentAcademicCycle } from "./advisor-evaluation-source.service.js";
import {
  assertActorContext,
  assertCanFinalizeOrEdit,
  type ResultActorContext,
} from "./result-authorization.js";

const individualMarkSchema = z
  .number({
    error: (issue) =>
      issue.input === undefined || issue.input === null
        ? "Individual mark is required"
        : "Individual mark must be a valid finite number",
  })
  .finite({ message: "Individual mark must be a finite number" })
  .min(GRADING_LIMITS.MIN_MARK, {
    message: `Individual mark must be at least ${GRADING_LIMITS.MIN_MARK}`,
  })
  .max(GRADING_LIMITS.INDIVIDUAL_MAX, {
    message: `Individual mark cannot exceed ${GRADING_LIMITS.INDIVIDUAL_MAX}`,
  });

export interface UpdateIndividualMarkInput {
  resultId: string;
  expectedVersion: number;
  individualMark: unknown;
}

/**
 * Provisional draft individual-mark update service.
 * Ownership of individual mark entry (M08 vs M10) remains open (UD-M10-04).
 */
export async function updateDraftIndividualMark(
  input: UpdateIndividualMarkInput,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<FinalResultRecord> {
  assertActorContext(actor);

  const parsed = individualMarkSchema.safeParse(input.individualMark);
  if (!parsed.success) {
    throw new ValidationError("Invalid individual mark", [
      { individualMark: parsed.error.issues.map((i) => i.message) },
    ]);
  }

  const existing = await repo.findById(input.resultId);
  if (!existing) {
    throw new NotFoundError("Result record not found");
  }

  if (await isCurrentAcademicCycle(existing.academicCycleId, repo)) {
    throw new ConflictError(
      "Individual mark for current-cycle results is supplied by Advisor Evaluation and cannot be edited by examiners",
    );
  }

  await assertCanFinalizeOrEdit(actor, existing.defenseRecordId, repo);

  if (existing.status !== RESULT_STATUS.DRAFT) {
    throw new ConflictError("Cannot modify a finalized or published result");
  }

  return repo.updateDraftIndividualMark({
    resultId: input.resultId,
    expectedVersion: input.expectedVersion,
    individualMark: parsed.data,
    actorId: actor.userId,
  });
}
