"use client";

import type { ReactNode } from "react";
import { ErrorAlert, FilterSelect } from "@/shared/components";
import { useAcademicYears } from "../hooks/use-reporting";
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
  const yearsQuery = useAcademicYears();
  const yearOptions = [
    { label: "All academic years", value: "ALL" },
    ...(yearsQuery.data ?? []).map((year) => ({
      label: year.name,
      value: year.id,
    })),
  ];

  const updateDate = (key: "from" | "to", value: string) => {
    const next = { ...filters };
    if (value) next[key] = value;
    else delete next[key];
    onChange(next);
  };

  const updateYear = (value: string) => {
    const otherFilters = { ...filters };
    delete otherFilters.academicYearId;
    onChange(
      value === "ALL" ? otherFilters : { ...otherFilters, academicYearId: value },
    );
  };

  return (
    <div className="space-y-3">
      {yearsQuery.error ? (
        <ErrorAlert
          error={yearsQuery.error}
          title="Unable to load academic years"
        />
      ) : null}
      <div className="flex flex-col gap-3 border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="space-y-1 text-sm font-medium text-[#334155]">
          <span>Academic year</span>
          <FilterSelect
            value={filters.academicYearId ?? "ALL"}
            onValueChange={updateYear}
            options={yearOptions}
            placeholder="All academic years"
            searchPlaceholder="Find academic year..."
            className="w-full sm:w-64"
          />
        </label>
        {showDateRange ? (
          <>
            <label className="space-y-1 text-sm font-medium text-[#334155]">
              <span>From</span>
              <input
                type="date"
                value={filters.from ?? ""}
                max={filters.to}
                onChange={(event) => updateDate("from", event.target.value)}
                className="h-10 w-full border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none sm:w-44"
              />
            </label>
            <label className="space-y-1 text-sm font-medium text-[#334155]">
              <span>To</span>
              <input
                type="date"
                value={filters.to ?? ""}
                min={filters.from}
                onChange={(event) => updateDate("to", event.target.value)}
                className="h-10 w-full border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none sm:w-44"
              />
            </label>
          </>
        ) : null}
        {actions ? (
          <div className="flex items-center gap-2 sm:ml-auto">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
