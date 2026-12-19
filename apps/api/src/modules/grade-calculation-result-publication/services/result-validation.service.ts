import { NotFoundError } from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import {
  RESULT_STATUS,
  type GradingComponentKey,
} from "../types/index.js";
import { resolveApprovedAdvisorEvaluationSource } from "./advisor-evaluation-source.service.js";
import { calculateFinalGrade } from "./grade-calculation.service.js";
import {
  assertActorContext,
  assertCanFinalizeOrEdit,
  type ResultActorContext,
} from "./result-authorization.js";

export interface FinalizationReadinessResult {
  isReady: boolean;
  missingComponents: GradingComponentKey[];
  invalidComponents: Partial<Record<GradingComponentKey, string>>;
  invalidState: string | null;
  blockingReasons: string[];
  calculatedTotal: number | null;
}

const COMPONENT_KEYS: readonly GradingComponentKey[] = [
  "documentation",
  "implementation",
  "proposal",
  "individual",
];

export async function validateFinalizationReadiness(
  resultId: string,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<FinalizationReadinessResult> {
  assertActorContext(actor);

  const result = await repo.findById(resultId);
  if (!result) {
    throw new NotFoundError("Result record not found");
  }

  if (actor.role !== "DEPARTMENT_HEAD") {
    await assertCanFinalizeOrEdit(actor, result.defenseRecordId, repo);
  }

  const missingComponents: GradingComponentKey[] = [];
  const invalidComponents: Partial<Record<GradingComponentKey, string>> = {};
  const blockingReasons: string[] = [];
  let invalidState: string | null = null;

  if (result.status !== RESULT_STATUS.DRAFT) {
    invalidState = `Result is in ${result.status} status; only DRAFT results can be finalized`;
    blockingReasons.push(invalidState);
  }

  const upstream = await repo.findUpstreamGradingRecordByGradeId(result.gradeId);
  if (!upstream) {
    blockingReasons.push("Upstream defense grading record not found");
  } else {
    if (
      upstream.gradeId !== result.gradeId ||
      upstream.defenseRecordId !== result.defenseRecordId
    ) {
      blockingReasons.push("Upstream grading record identity mismatch");
    }
    if (upstream.defenseStatus !== "COMPLETED") {
      blockingReasons.push("Final defense has not been completed");
    }
    if (upstream.sourceGradingStatus !== "SUBMITTED") {
      blockingReasons.push("Upstream student grade has not been submitted");
    }
    if (upstream.gradeVersion !== result.sourceGradeVersion) {
      blockingReasons.push("Source grading record version is stale");
    }
  }

  const advisorSource = await resolveApprovedAdvisorEvaluationSource({
    groupId: result.groupId,
    academicCycleId: result.academicCycleId,
    studentProfileId: result.studentProfileId,
  });

  const componentMap: Record<GradingComponentKey, number | null> = {
    documentation: result.documentationMark,
    implementation: result.implementationMark,
    proposal: result.proposalMark,
    individual: advisorSource ? advisorSource.individualMark : null,
  };

  for (const key of COMPONENT_KEYS) {
    if (componentMap[key] === null || componentMap[key] === undefined) {
      missingComponents.push(key);
    }
  }

  if (!advisorSource) {
    blockingReasons.push(
      "Approved Advisor Evaluation (CP1–CP6) is required for the Individual component (20 marks)",
    );
  } else if (missingComponents.length > 0) {
    blockingReasons.push(
      `Missing grading components: ${missingComponents.join(", ")}`,
    );
  }

  let calculatedTotal: number | null = null;
  if (missingComponents.length === 0) {
    try {
      const calc = calculateFinalGrade(componentMap);
      if (blockingReasons.length === 0) {
        calculatedTotal = calc.total;
      }
    } catch (err) {
      blockingReasons.push(
        err instanceof Error ? err.message : "Invalid grading component values",
      );
    }
  }

  return {
    isReady: blockingReasons.length === 0 && calculatedTotal !== null,
    missingComponents,
    invalidComponents,
    invalidState,
    blockingReasons,
    calculatedTotal,
  };
}
