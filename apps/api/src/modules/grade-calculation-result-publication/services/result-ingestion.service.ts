import { randomUUID } from "node:crypto";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import type {
  GradingComponentKey,
  IngestResultsInput,
  ResultIngestionItemSummary,
  ResultIngestionSummary,
  UpstreamFilterOptions,
  UpstreamGradingRecord,
} from "../types/index.js";
import { calculateFinalGrade } from "./grade-calculation.service.js";
import {
  assertActorContext,
  assertCanFinalizeOrEdit,
  assertCanIngestResults,
  type ResultActorContext,
} from "./result-authorization.js";

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function evaluateUpstreamEligibility(
  upstream: UpstreamGradingRecord,
  expectedDefenseRecordId?: string,
): string | null {
  if (
    !hasText(upstream.gradeId) ||
    !hasText(upstream.defenseRecordId) ||
    !hasText(upstream.academicCycleId) ||
    !hasText(upstream.groupId) ||
    !hasText(upstream.studentProfileId) ||
    !hasText(upstream.studentUserId)
  ) {
    return "Upstream grading record is missing required identifiers";
  }

  if (
    expectedDefenseRecordId !== undefined &&
    upstream.defenseRecordId !== expectedDefenseRecordId
  ) {
    return "Upstream grade does not belong to target defense record";
  }

  if (
    (upstream.defenseAcademicCycleId !== undefined &&
      upstream.defenseAcademicCycleId !== upstream.academicCycleId) ||
    (upstream.defenseGroupId !== undefined &&
      upstream.defenseGroupId !== upstream.groupId)
  ) {
    return "Upstream grading record identifiers do not match parent defense record";
  }

  if (upstream.studentIsActive === false) {
    return "Associated student user account is inactive";
  }

  if (
    upstream.studentRole !== undefined &&
    upstream.studentRole !== "STUDENT"
  ) {
    return "Associated user account does not hold the STUDENT role";
  }

  if (upstream.defenseStatus !== "COMPLETED") {
    return `Defense record status is ${upstream.defenseStatus}; only COMPLETED defenses can be ingested`;
  }

  if (upstream.sourceGradingStatus !== "SUBMITTED") {
    return `Upstream grade status is ${upstream.sourceGradingStatus}; only SUBMITTED grades can be ingested`;
  }

  if (!Number.isInteger(upstream.gradeVersion) || upstream.gradeVersion < 1) {
    return "Upstream grade version is invalid";
  }

  const componentMarks: Record<GradingComponentKey, number | null> = {
    documentation: upstream.documentationMark,
    implementation: upstream.implementationMark,
    proposal: upstream.proposalMark,
    individual: upstream.individualMark,
  };

  const missing = (Object.keys(componentMarks) as GradingComponentKey[]).filter(
    (key) => componentMarks[key] === null || componentMarks[key] === undefined,
  );
  if (missing.length > 0) {
    return `Missing grading components: ${missing.join(", ")}`;
  }

  try {
    calculateFinalGrade(componentMarks);
  } catch (err) {
    return err instanceof Error
      ? err.message
      : "Invalid grading component scores";
  }

  return null;
}

async function ingestSingleGrade(
  upstream: UpstreamGradingRecord,
  actorId: string,
  repo: IResultRepository,
): Promise<ResultIngestionItemSummary> {
  const baseItem = {
    gradeId: upstream.gradeId,
    defenseRecordId: upstream.defenseRecordId,
    studentProfileId: upstream.studentProfileId,
    studentUserId: upstream.studentUserId,
  };

  const existing = await repo.findByGradeId(upstream.gradeId);
  if (existing) {
    return {
      ...baseItem,
      status: "ALREADY_EXISTS",
      resultId: existing.id,
      reason: "Result record already exists for this grade",
    };
  }

  try {
    const created = await repo.createDraftResult({
      id: randomUUID(),
      upstream,
      actorId,
      reason: "Ingested from submitted M08 defense grade",
    });
    return { ...baseItem, status: "CREATED", resultId: created.id, reason: null };
  } catch (err) {
    if (err instanceof ConflictError) {
      const concurrent = await repo.findByGradeId(upstream.gradeId);
      if (concurrent) {
        return {
          ...baseItem,
          status: "ALREADY_EXISTS",
          resultId: concurrent.id,
          reason: "Result record already created by a concurrent request",
        };
      }
      return { ...baseItem, status: "FAILED", resultId: null, reason: err.message };
    }

    if (err instanceof ValidationError || err instanceof NotFoundError) {
      return { ...baseItem, status: "FAILED", resultId: null, reason: err.message };
    }

    return {
      ...baseItem,
      status: "FAILED",
      resultId: null,
      reason: "Failed to persist ingested draft result",
    };
  }
}

export async function ingestEligibleDefenseResults(
  input: IngestResultsInput,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<ResultIngestionSummary> {
  assertActorContext(actor);
  assertCanIngestResults(actor);

  if (input.defenseRecordId !== undefined) {
    const exists = await repo.doesDefenseRecordExist(input.defenseRecordId);
    if (!exists) {
      throw new NotFoundError("Defense record not found");
    }
    if (actor.role === "EXAMINER_COMMITTEE") {
      await assertCanFinalizeOrEdit(actor, input.defenseRecordId, repo);
    }
  }

  const scopedFilters: UpstreamFilterOptions = {
    ...(actor.role === "EXAMINER_COMMITTEE" ? { examinerId: actor.userId } : {}),
    ...(input.academicCycleId !== undefined
      ? { academicCycleId: input.academicCycleId }
      : {}),
    ...(input.groupId !== undefined ? { groupId: input.groupId } : {}),
    ...(input.defenseRecordId !== undefined
      ? { defenseRecordId: input.defenseRecordId }
      : {}),
  };

  const candidates = await repo.listUpstreamGradingRecords(scopedFilters);
  const summary: ResultIngestionSummary = {
    scanned: candidates.length,
    eligible: 0,
    created: 0,
    alreadyExists: 0,
    skipped: 0,
    failed: 0,
    items: [],
  };

  for (const upstream of candidates) {
    const rejectionReason = evaluateUpstreamEligibility(
      upstream,
      input.defenseRecordId,
    );
    if (rejectionReason !== null) {
      summary.skipped += 1;
      summary.items.push({
        gradeId: upstream.gradeId,
        defenseRecordId: upstream.defenseRecordId,
        studentProfileId: upstream.studentProfileId,
        studentUserId: upstream.studentUserId,
        status: "SKIPPED",
        resultId: null,
        reason: rejectionReason,
      });
      continue;
    }

    summary.eligible += 1;
    const outcome = await ingestSingleGrade(upstream, actor.userId, repo);
    summary.items.push(outcome);

    if (outcome.status === "CREATED") {
      summary.created += 1;
    } else if (outcome.status === "ALREADY_EXISTS") {
      summary.alreadyExists += 1;
    } else {
      summary.failed += 1;
    }
  }

  return summary;
}
