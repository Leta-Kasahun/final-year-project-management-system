"use client";

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FilterSelect, FormField, TableToolbar } from "@/shared/components";
import type { ResultStatus } from "../types/result.types";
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

export function ResultTableToolbar({
  filters,
  onChange,
  onReset,
}: {
  filters: ResultFilterInputs;
  onChange: (filters: ResultFilterInputs) => void;
  onReset: () => void;
}) {
  const id = useId();
  const hasInputs = Object.values(filters).some(Boolean);

  return (
    <div className="border border-border-default bg-bg-surface">
      <TableToolbar
        className="border-0"
        search={filters.search}
        searchLabel="Search by student name or ID"
        searchPlaceholder="Search by student name or ID"
        searchMaxLength={100}
        onSearchChange={(search) => onChange({ ...filters, search })}
        filters={
          <FilterSelect
            value={filters.status}
            onValueChange={(status) => onChange({ ...filters, status })}
            options={statusOptions}
            ariaLabel="Result status"
          />
        }
        actions={<Button variant="outline" disabled={!hasInputs} onClick={onReset}>Clear search and filters</Button>}
      />
      <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
        {([
          ["academicCycleId", "Academic cycle ID"],
          ["groupId", "Project group ID"],
        ] as const).map(([key, label]) => {
          const invalid = !isValidFilterId(filters[key]);
          return (
            <FormField
              key={key}
              label={label}
              htmlFor={`${id}-${key}`}
              error={invalid ? "Use letters, digits, underscores or hyphens." : undefined}
            >
              <Input
                id={`${id}-${key}`}
                value={filters[key]}
                maxLength={100}
                aria-invalid={invalid}
                placeholder="Any"
                onChange={(event) => onChange({ ...filters, [key]: event.target.value })}
              />
            </FormField>
          );
        })}
      </div>
    </div>
  );
}
