"use client";

import { Button } from "@/components/ui/button";
import { FilterSelect, TableToolbar } from "@/shared/components";
import type { AcademicCycleSummary, ResultStatus } from "../types/result.types";
import { RESULT_STATUS_LABELS } from "../utils/result-display";

export interface ResultFilterInputs {
  search: string;
  status: string;
  academicCycleId: string;
  groupId: string;
}

export const emptyResultFilters: ResultFilterInputs = {
  search: "",
  status: "",
  academicCycleId: "",
  groupId: "",
};

const statusOptions = [
  { label: "All statuses", value: "" },
  ...Object.entries(RESULT_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

export function getResultStatus(value: string): ResultStatus | undefined {
  switch (value) {
    case "DRAFT":
    case "FINALIZED":
    case "PUBLISHED":
      return value;
  }
}

export function isValidFilterId(id: string) {
  return /^[\w-]{0,100}$/.test(id.trim());
}

export function buildAcademicCycleOptions(
  cycles: readonly AcademicCycleSummary[] | undefined,
  activeCycleId: string | null | undefined,
  currentCycleId: string,
) {
  const options = [{ label: "All academic cycles", value: "" }];
  const seen = new Set<string>([""]);

  for (const cycle of cycles ?? []) {
    if (seen.has(cycle.id)) continue;
    seen.add(cycle.id);
    const isActive = cycle.id === activeCycleId || cycle.isActive;
    options.push({
      value: cycle.id,
      label: isActive ? `${cycle.name} (Active)` : cycle.name,
    });
  }

  if (currentCycleId && !seen.has(currentCycleId)) {
    options.push({ value: currentCycleId, label: currentCycleId });
  }

  return options;
}

export function ResultTableToolbar({
  filters,
  cycles,
  activeCycleId,
  onChange,
  onReset,
}: {
  filters: ResultFilterInputs;
  cycles?: readonly AcademicCycleSummary[] | undefined;
  activeCycleId?: string | null | undefined;
  onChange: (filters: ResultFilterInputs) => void;
  onReset: () => void;
}) {
  const hasInputs = Object.values(filters).some(Boolean);
  const cycleOptions = buildAcademicCycleOptions(cycles, activeCycleId, filters.academicCycleId);

  return (
    <div className="border border-border-default bg-bg-surface">
      <TableToolbar
        className="border-0"
        search={filters.search}
        searchLabel="Search by student, project name, or ID"
        searchPlaceholder="Search by student, project name, or ID"
        searchMaxLength={100}
        onSearchChange={(search) => onChange({ ...filters, search })}
        filters={
          <div className="flex flex-wrap items-center gap-3">
            <FilterSelect
              value={filters.status}
              onValueChange={(status) => onChange({ ...filters, status })}
              options={statusOptions}
              ariaLabel="Result status"
              placeholder="All statuses"
              searchPlaceholder="Filter statuses..."
            />
            <FilterSelect
              value={filters.academicCycleId}
              onValueChange={(academicCycleId) => onChange({ ...filters, academicCycleId })}
              options={cycleOptions}
              ariaLabel="Academic cycle"
              placeholder="All academic cycles"
              searchPlaceholder="Search academic cycles..."
            />
          </div>
        }
        actions={
          <Button
            variant="outline"
            disabled={!hasInputs}
            onClick={onReset}
            className="rounded-none"
          >
            Clear search and filters
          </Button>
        }
      />
    </div>
  );
}
