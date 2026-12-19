"use client";

import { Button } from "@/components/ui/button";
import type { PaginationMetadata } from "@/shared/types";

export interface DataPaginationProps {
  pagination: PaginationMetadata;
  onPageChange: (page: number) => void;
  label: string;
  onLimitChange?: ((limit: number) => void) | undefined;
  pageSizeOptions?: readonly number[] | undefined;
}

export function DataPagination({
  pagination,
  onPageChange,
  label,
  onLimitChange,
  pageSizeOptions = [10, 25, 50, 100],
}: DataPaginationProps) {
  const { page, limit, total, totalPages } = pagination;
  const first = total ? (page - 1) * limit + 1 : 0;
  const last = Math.min(page * limit, total);
  const safeTotalPages = Math.max(1, totalPages);

  return (
    <nav
      aria-label={`${label} pagination`}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default p-4"
    >
      <p className="text-sm text-text-body">
        Showing {first}–{last} of {total} {label}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {onLimitChange && (
          <label className="flex items-center gap-2 text-sm text-text-body">
            <span>Rows per page</span>
            <select
              className="h-8 rounded-none border border-border-default bg-bg-surface px-2 text-sm text-text-primary focus-visible:outline-2 focus-visible:outline-ring"
              value={limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
        <Button
          variant="outline"
          size="sm"
          className="rounded-none"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="text-sm tabular-nums text-text-body">
          Page {page} of {safeTotalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="rounded-none"
          disabled={page >= Math.min(1000, safeTotalPages)}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
