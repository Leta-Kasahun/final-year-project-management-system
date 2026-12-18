import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import { RESULT_STATUS, type FinalResultRecord } from "../types/index.js";
import {
  isCurrentAcademicCycle,
  resolveApprovedAdvisorEvaluationSource,
} from "./advisor-evaluation-source.service.js";
import { calculateFinalGrade } from "./grade-calculation.service.js";
import {
  assertActorContext,
  assertCanFinalizeOrEdit,
  type ResultActorContext,
} from "./result-authorization.js";

export interface FinalizeResultRequest {
  resultId: string;
  expectedVersion: number;
}

export async function finalizeResult(
  input: FinalizeResultRequest,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<FinalResultRecord> {
  assertActorContext(actor);

  const existing = await repo.findById(input.resultId);
  if (!existing) {
    throw new NotFoundError("Result record not found");
  }

  await assertCanFinalizeOrEdit(actor, existing.defenseRecordId, repo);

  if (existing.status !== RESULT_STATUS.DRAFT) {
    throw new ConflictError("Result is already finalized or published");
  }

  const upstream = await repo.findUpstreamGradingRecordByGradeId(
    existing.gradeId,
  );
  if (!upstream) {
    throw new NotFoundError("Upstream defense grading record not found");
  }

  if (
    upstream.gradeId !== existing.gradeId ||
    upstream.defenseRecordId !== existing.defenseRecordId
  ) {
    throw new ConflictError("Upstream grading record identity mismatch");
  }

  if (upstream.defenseStatus !== "COMPLETED") {
    throw new ValidationError(
      "Cannot finalize result before final defense is completed",
    );
  }

  if (upstream.sourceGradingStatus !== "SUBMITTED") {
    throw new ValidationError(
      "Cannot finalize result before upstream student grade is submitted",
    );
  }

  if (upstream.gradeVersion !== existing.sourceGradeVersion) {
    throw new ConflictError(
      "Source grading record has changed; please refresh before finalizing",
    );
  }

  const isCurrent = await isCurrentAcademicCycle(existing.academicCycleId, repo);
  const advisorSource = isCurrent
    ? await resolveApprovedAdvisorEvaluationSource({
        groupId: existing.groupId,
        academicCycleId: existing.academicCycleId,
        studentProfileId: existing.studentProfileId,
      })
    : undefined;

  const calculated = calculateFinalGrade({
    documentation: existing.documentationMark,
    implementation: existing.implementationMark,
    proposal: existing.proposalMark,
    individual: advisorSource ? advisorSource.individualMark : existing.individualMark,
  });

  return repo.finalizeResultAtomically({
    resultId: existing.id,
    expectedVersion: input.expectedVersion,
    documentationMark: calculated.documentation,
    implementationMark: calculated.implementation,
    proposalMark: calculated.proposal,
    individualMark: calculated.individual,
    totalMark: calculated.total,
    actorId: actor.userId,
    ...(advisorSource ? { advisorEvaluationSource: advisorSource } : {}),
  });
}
