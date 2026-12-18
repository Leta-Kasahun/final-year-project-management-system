import { formatIsoDate } from "@/shared/utils";
import type { SelectOption } from "@/shared/types";
import type { AcademicCycle } from "../types";

export type CycleStatus = "ACTIVE" | "UPCOMING" | "COMPLETED";
export type CycleStatusFilter = "ALL" | CycleStatus;
export type CycleSortField = "name" | "startDate" | "endDate" | "createdAt";
export type SortOrder = "asc" | "desc";

export interface CycleFilterSortOptions {
  search: string;
  status: CycleStatusFilter;
  sortBy: CycleSortField;
  sortOrder: SortOrder;
}

export const CYCLE_STATUS_LABELS: Record<CycleStatus, string> = {
  ACTIVE: "Active",
  UPCOMING: "Upcoming",
  COMPLETED: "Completed",
};

export const CYCLE_STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { label: "All Statuses", value: "ALL" },
  { label: CYCLE_STATUS_LABELS.ACTIVE, value: "ACTIVE" },
  { label: CYCLE_STATUS_LABELS.UPCOMING, value: "UPCOMING" },
  { label: CYCLE_STATUS_LABELS.COMPLETED, value: "COMPLETED" },
];

function extractDateKey(value: string | Date): string {
  if (typeof value === "string") {
    const match = /^\d{4}-\d{2}-\d{2}/.exec(value.trim());
    if (match) return match[0];
    if (!value.trim()) return "";
  }
  return formatIsoDate(value);
}

/**
 * Returns the next calendar day in YYYY-MM-DD format for minimum end-date bounds.
 */
export function getNextIsoDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return "";

  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + 1),
  );
  return date.toISOString().slice(0, 10);
}

/**
 * Computes whether an academic cycle is currently active, upcoming, or completed.
 */
export function getCycleStatus(
  cycle: Pick<AcademicCycle, "startDate" | "endDate">,
  referenceDate: Date | string = "",
): CycleStatus {
  const todayKey = extractDateKey(referenceDate);
  if (!todayKey) return "ACTIVE";

  const startKey = extractDateKey(cycle.startDate);
  const endKey = extractDateKey(cycle.endDate);

  if (endKey && todayKey > endKey) return "COMPLETED";
  if (startKey && todayKey < startKey) return "UPCOMING";
  return "ACTIVE";
}

function compareCycleValues(
  a: AcademicCycle,
  b: AcademicCycle,
  sortBy: CycleSortField,
): number {
  if (sortBy === "name") {
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  }
  const timeA = Date.parse(a[sortBy]) || 0;
  const timeB = Date.parse(b[sortBy]) || 0;
  return timeA - timeB;
}

/**
 * Filters academic cycles by search query and lifecycle status, then sorts them.
 */
export function filterAndSortCycles(
  cycles: readonly AcademicCycle[],
  options: CycleFilterSortOptions,
  referenceDate: Date | string = "",
): AcademicCycle[] {
  const query = options.search.trim().toLowerCase();

  const filtered = cycles.filter((cycle) => {
    if (query && !cycle.name.toLowerCase().includes(query)) {
      return false;
    }
    if (
      options.status !== "ALL" &&
      getCycleStatus(cycle, referenceDate) !== options.status
    ) {
      return false;
    }
    return true;
  });

  const direction = options.sortOrder === "asc" ? 1 : -1;
  return [...filtered].sort(
    (a, b) => compareCycleValues(a, b, options.sortBy) * direction,
  );
}
