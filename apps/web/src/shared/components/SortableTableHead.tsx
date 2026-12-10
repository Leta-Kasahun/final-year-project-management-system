"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib";

interface SortableTableHeadProps {
  label: string;
  field: string;
  sortBy?: string | undefined;
  sortOrder?: "asc" | "desc" | undefined;
  onSort: (field: string) => void;
  className?: string;
}

export function SortableTableHead({
  label,
  field,
  sortBy,
  sortOrder,
  onSort,
  className,
}: SortableTableHeadProps) {
  const isActive = sortBy === field;
  const isAsc = isActive && sortOrder === "asc";
  const isDesc = isActive && sortOrder === "desc";

  return (
    <TableHead className={cn("font-semibold text-[#0F172A]", className)}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1.5 text-left font-semibold text-[#0F172A] hover:text-[#279FD8] transition-colors cursor-pointer"
      >
        <span>{label}</span>
        <span
          aria-hidden="true"
          className="inline-flex flex-col items-center justify-center gap-[2px] leading-none"
        >
          <ChevronUp
            className={cn(
              "size-3 -mb-0.5",
              isAsc ? "text-[#48B5E8]" : "text-[#94A3B8]",
            )}
          />
          <ChevronDown
            className={cn(
              "size-3 -mt-0.5",
              isDesc ? "text-[#48B5E8]" : "text-[#94A3B8]",
            )}
          />
        </span>
      </button>
    </TableHead>
  );
}
