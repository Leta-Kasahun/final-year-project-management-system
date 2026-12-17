import type { IResultRepository } from "../repository/result.repository.interface.js";
import type {
  AcademicCycleMetadata,
  AcademicCycleResolutionSummary,
  AcademicCycleSummary,
} from "../types/index.js";
import {
  assertActorContext,
  assertCanViewCycleMetadata,
  type ResultActorContext,
} from "./result-authorization.js";

export interface ResolveAcademicCycleOptions {
  explicitAcademicCycleId?: string | undefined;
  now?: Date | undefined;
}

function toTimestamp(iso: string): number {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? Number.NaN : time;
}

/**
 * Checks whether now falls inclusively within [startDate, endDate].
 */
export function isCycleActiveAt(
  cycle: Pick<AcademicCycleMetadata, "startDate" | "endDate">,
  now: Date = new Date(),
): boolean {
  const nowMs = now.getTime();
  const startMs = toTimestamp(cycle.startDate);
  const endMs = toTimestamp(cycle.endDate);
  if (Number.isNaN(nowMs) || Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return false;
  }
  return startMs <= nowMs && nowMs <= endMs;
}

/**
 * Deterministic ordering per UD-M10-13:
 * 1) startDate DESC
 * 2) createdAt DESC (if present)
 * 3) id ASC (tie-breaker for identical startDate & createdAt)
 */
export function compareAcademicCyclesDesc(
  a: AcademicCycleMetadata,
  b: AcademicCycleMetadata,
): number {
  const startDiff = toTimestamp(b.startDate) - toTimestamp(a.startDate);
  if (Number.isFinite(startDiff) && startDiff !== 0) {
    return startDiff;
  }

  const createdA = a.createdAt ? toTimestamp(a.createdAt) : Number.NaN;
  const createdB = b.createdAt ? toTimestamp(b.createdAt) : Number.NaN;
  if (
    Number.isFinite(createdA) &&
    Number.isFinite(createdB) &&
    createdB !== createdA
  ) {
    return createdB - createdA;
  }

  return a.id.localeCompare(b.id);
}

/**
 * Pure active academic cycle resolver supporting injectable clock and explicit cycle precedence.
 */
export function resolveAcademicCycleSelection(
  cycles: readonly AcademicCycleMetadata[],
  options: ResolveAcademicCycleOptions = {},
): AcademicCycleResolutionSummary {
  const now = options.now ?? new Date();
  const sorted = [...cycles].sort(compareAcademicCyclesDesc);

  const enriched: AcademicCycleSummary[] = sorted.map((cycle) => ({
    ...cycle,
    isActive: isCycleActiveAt(cycle, now),
  }));

  const matchingActive = enriched.filter((cycle) => cycle.isActive);
  const activeCycle = matchingActive[0] ?? null;

  if (options.explicitAcademicCycleId !== undefined) {
    const selectedCycle =
      enriched.find((cycle) => cycle.id === options.explicitAcademicCycleId) ??
      null;
    return {
      activeCycle,
      selectedCycle,
      resolutionMode: "explicit",
      hasMultipleActiveCycles: matchingActive.length > 1,
      matchingActiveCycleCount: matchingActive.length,
      cycles: enriched,
    };
  }

  return {
    activeCycle,
    selectedCycle: activeCycle,
    resolutionMode: activeCycle ? "active_date_range" : "none",
    hasMultipleActiveCycles: matchingActive.length > 1,
    matchingActiveCycleCount: matchingActive.length,
    cycles: enriched,
  };
}

export async function getResolvedAcademicCycles(
  options: ResolveAcademicCycleOptions,
  actor: ResultActorContext,
  repo: IResultRepository,
): Promise<AcademicCycleResolutionSummary> {
  assertActorContext(actor);
  assertCanViewCycleMetadata(actor);
  const cycles = await repo.listAcademicCycles();
  return resolveAcademicCycleSelection(cycles, options);
}
