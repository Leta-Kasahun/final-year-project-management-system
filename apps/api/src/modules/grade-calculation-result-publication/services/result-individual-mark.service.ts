import {
  ConflictError,
} from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import type { FinalResultRecord } from "../types/index.js";
import {
  assertActorContext,
  type ResultActorContext,
} from "./result-authorization.js";

export interface UpdateIndividualMarkInput {
  resultId: string;
  expectedVersion: number;
  individualMark: unknown;
}

/**
 * Direct examiner/manual editing of the Individual component (20 marks) is permanently
 * disabled for all academic cycles. The Individual component comes exclusively from
 * the approved Advisor Evaluation (CP1–CP6).
 */
export async function updateDraftIndividualMark(
  _input: UpdateIndividualMarkInput,
  actor: ResultActorContext,
  _repo: IResultRepository,
): Promise<FinalResultRecord> {
  assertActorContext(actor);

  throw new ConflictError(
    "Individual mark cannot be entered or edited here. For all academic cycles, the Individual component (20 marks) comes exclusively from the approved Advisor Evaluation (CP1–CP6).",
  );
}
