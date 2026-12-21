"use client";

import type { ReactNode } from "react";
import { DatePicker, ErrorAlert, FilterSelect } from "@/shared/components";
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

  return (
    <div className="space-y-3">
      {cyclesQuery.error ? (
        <ErrorAlert
          error={cyclesQuery.error}
          title="Unable to load academic cycles"
        />
      ) : null}
      <div className="flex flex-col gap-3 border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="space-y-1 text-sm font-medium text-[#334155]">
          <span>Academic cycle</span>
          <FilterSelect
            value={filters.academicCycleId ?? "ALL"}
            onValueChange={updateCycle}
            options={cycleOptions}
            placeholder="All academic cycles"
            searchPlaceholder="Find academic cycle..."
            className="w-full sm:w-64"
          />
        </label>
        {showDateRange ? (
          <>
            <div className="space-y-1 text-sm font-medium text-[#334155]">
              <span>From</span>
              <DatePicker
                value={filters.from ?? ""}
                maxDate={filters.to}
                onChange={(val) => updateDate("from", val)}
                placeholder="From date"
                className="w-full sm:w-44"
              />
            </div>
            <div className="space-y-1 text-sm font-medium text-[#334155]">
              <span>To</span>
              <DatePicker
                value={filters.to ?? ""}
                minDate={filters.from}
                onChange={(val) => updateDate("to", val)}
                placeholder="To date"
                className="w-full sm:w-44"
              />
            </div>
          </>
        ) : null}
        {actions ? (
          <div className="flex items-center gap-2 sm:ml-auto">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
