"use client";

import type { ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterMenu, TableToolbar } from "@/shared/components";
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
  extraActions,
}: {
  filters: ResultFilterInputs;
  cycles?: readonly AcademicCycleSummary[] | undefined;
  activeCycleId?: string | null | undefined;
  onChange: (filters: ResultFilterInputs) => void;
  onReset: () => void;
  extraActions?: ReactNode;
}) {
  const hasInputs = Object.values(filters).some(Boolean);
  const cycleOptions = buildAcademicCycleOptions(cycles, activeCycleId, filters.academicCycleId);

  return (
    <TableToolbar
      className="gap-2"
      search={filters.search}
      searchLabel="Search by student, project name, or ID"
      searchPlaceholder="Search student, project, or ID..."
      searchMaxLength={100}
      searchClassName="sm:w-44 xl:w-56"
      onSearchChange={(search) => onChange({ ...filters, search })}
      filters={
        <div className="flex flex-wrap items-center gap-2">
          <FilterMenu
            value={filters.status}
            defaultValue=""
            onValueChange={(status) => onChange({ ...filters, status })}
            options={statusOptions}
            label="Status"
            ariaLabel="Filter by result status"
            searchPlaceholder="Filter statuses..."
          />
          <FilterMenu
            value={filters.academicCycleId}
            defaultValue=""
            onValueChange={(academicCycleId) =>
              onChange({ ...filters, academicCycleId })
            }
            options={cycleOptions}
            label="Cycle"
            ariaLabel="Filter by academic cycle"
            searchPlaceholder="Search academic cycles..."
          />
        </div>
      }
      actions={
        hasInputs || extraActions ? (
          <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
            {hasInputs ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onReset}
                className="shrink-0 whitespace-nowrap text-xs text-[#64748B] hover:text-[#0F172A]"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset</span>
              </Button>
            ) : null}
            {extraActions}
          </div>
        ) : null
      }
    />
  );
}
