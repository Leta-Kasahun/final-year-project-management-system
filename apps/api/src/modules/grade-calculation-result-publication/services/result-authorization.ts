import {
  ForbiddenError,
  UnauthorizedError,
} from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import { RESULT_STATUS, type FinalResultRecord } from "../types/index.js";

export type SystemRole =
  | "SUPER_ADMIN"
  | "DEPARTMENT_HEAD"
  | "STUDENT"
  | "ADVISOR"
  | "EXAMINER_COMMITTEE"
  | "PROPOSAL_COMMITTEE";

export interface ResultActorContext {
  userId: string;
  role: SystemRole;
  assignedDefenseIds?: readonly string[];
}

export function assertActorContext(
  actor: ResultActorContext | null | undefined,
): asserts actor is ResultActorContext {
  if (!actor || !actor.userId || !actor.role) {
    throw new UnauthorizedError("Authenticated actor context is required");
  }
}

export async function assertCanViewResult(
  actor: ResultActorContext,
  result: FinalResultRecord,
  repo: IResultRepository,
): Promise<void> {
  if (actor.role === "DEPARTMENT_HEAD") {
    return;
  }

  if (actor.role === "EXAMINER_COMMITTEE") {
    const inScope =
      actor.assignedDefenseIds?.includes(result.defenseRecordId) ||
      (await repo.isExaminerAssigned(actor.userId, result.defenseRecordId));
    if (!inScope) {
      throw new ForbiddenError("Examiner is not assigned to this defense");
    }
    return;
  }

  if (actor.role === "STUDENT") {
    if (
      result.studentUserId !== actor.userId ||
      result.status !== RESULT_STATUS.PUBLISHED
    ) {
      throw new ForbiddenError("You are not authorized to view this result");
    }
    return;
  }

  throw new ForbiddenError("You are not authorized to view this result");
}

/**
 * Provisional development-only authorization for draft editing & finalization.
 * Production finalization permission remains unresolved (UD-M10-06).
 * SUPER_ADMIN is explicitly denied academic finalization rights.
 */
export async function assertCanFinalizeOrEdit(
  actor: ResultActorContext,
  defenseRecordId: string,
  repo: IResultRepository,
): Promise<void> {
  if (actor.role === "SUPER_ADMIN") {
    throw new ForbiddenError(
      "Super Admin does not have academic grading or finalization authority",
    );
  }

  if (actor.role === "EXAMINER_COMMITTEE") {
    const inScope =
      actor.assignedDefenseIds?.includes(defenseRecordId) ||
      (await repo.isExaminerAssigned(actor.userId, defenseRecordId));
    if (!inScope) {
      throw new ForbiddenError("Examiner is not assigned to this defense");
    }
    return;
  }

  throw new ForbiddenError(
    "You are not authorized to modify or finalize this result",
  );
}

/**
 * Approved ingestion authorization (UD-M10-16):
 * - EXAMINER_COMMITTEE: assigned defenses only (enforced in ingestion service)
 * - DEPARTMENT_HEAD: department-wide completed defenses
 */
export function assertCanIngestResults(actor: ResultActorContext): void {
  if (actor.role === "SUPER_ADMIN") {
    throw new ForbiddenError(
      "Super Admin does not have academic grading or result ingestion authority",
    );
  }

  if (
    actor.role !== "EXAMINER_COMMITTEE" &&
    actor.role !== "DEPARTMENT_HEAD"
  ) {
    throw new ForbiddenError(
      "You are not authorized to trigger defense result ingestion",
    );
  }
}

export function assertCanViewCycleMetadata(actor: ResultActorContext): void {
  if (
    actor.role !== "EXAMINER_COMMITTEE" &&
    actor.role !== "DEPARTMENT_HEAD"
  ) {
    throw new ForbiddenError(
      "You are not authorized to inspect result academic cycles",
    );
  }
}

/**
 * Approved publication authorization (UD-M10-07):
 * Strictly DEPARTMENT_HEAD only; Examiner Committee retains finalization only.
 */
export function assertCanPublishResults(actor: ResultActorContext): void {
  if (actor.role === "SUPER_ADMIN") {
    throw new ForbiddenError(
      "Super Admin does not have academic result publication authority",
    );
  }

  if (actor.role !== "DEPARTMENT_HEAD") {
    throw new ForbiddenError(
      "Only Department Heads are authorized to publish finalized results",
    );
  }
}

export function assertCanViewOwnPublishedResults(
  actor: ResultActorContext,
): void {
  if (actor.role !== "STUDENT") {
    throw new ForbiddenError(
      "Only authenticated students can access their own published results",
    );
  }
}
