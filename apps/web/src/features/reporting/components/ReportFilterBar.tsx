"use client";

import type { ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DatePicker, ErrorAlert, FilterMenu } from "@/shared/components";
import { useAcademicCycles } from "../hooks/use-reporting";
import type { ReportingFilters } from "../types/reporting.types";

interface ReportFilterBarProps {
  filters: ReportingFilters;
  onChange: (filters: ReportingFilters) => void;
  showDateRange?: boolean;
  actions?: ReactNode;
}

export function ReportFilterBar({
  filters,
  onChange,
  showDateRange = true,
  actions,
}: ReportFilterBarProps) {
  const cyclesQuery = useAcademicCycles();
  const cycleOptions = [
    { label: "All academic cycles", value: "ALL" },
    ...(cyclesQuery.data ?? []).map((cycle) => ({
      label: cycle.name,
      value: cycle.id,
    })),
  ];

  const updateDate = (key: "from" | "to", value: string) => {
    const next = { ...filters };
    if (value) next[key] = value;
    else delete next[key];
    onChange(next);
  };

  const updateCycle = (value: string) => {
    const otherFilters = { ...filters };
    delete otherFilters.academicCycleId;
    onChange(
      value === "ALL" ? otherFilters : { ...otherFilters, academicCycleId: value },
    );
  };

  const hasActiveFilters = Boolean(
    filters.academicCycleId || filters.from || filters.to,
  );

  return (
    <div className="space-y-3">
      {cyclesQuery.error ? (
        <ErrorAlert
          error={cyclesQuery.error}
          title="Unable to load academic cycles"
        />
      ) : null}
      <div className="flex flex-col gap-3 border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <FilterMenu
            value={filters.academicCycleId ?? "ALL"}
            onValueChange={updateCycle}
            options={cycleOptions}
            label="Cycle"
            ariaLabel="Filter by academic cycle"
            searchPlaceholder="Find academic cycle..."
          />
          {showDateRange ? (
            <>
              <DatePicker
                value={filters.from ?? ""}
                maxDate={filters.to}
                onChange={(val) => updateDate("from", val)}
                placeholder="From date"
                className="w-full sm:w-40"
              />
              <DatePicker
                value={filters.to ?? ""}
                minDate={filters.from}
                onChange={(val) => updateDate("to", val)}
                placeholder="To date"
                className="w-full sm:w-40"
              />
            </>
          ) : null}
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange({})}
              className="text-xs text-[#64748B] hover:text-[#0F172A]"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </Button>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
