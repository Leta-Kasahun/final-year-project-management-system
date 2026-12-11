"use client";

import { Button } from "@/components/ui/button";
import type { PaginationMetadata } from "@/shared/types";

interface TablePaginationProps {
  pagination?: PaginationMetadata | undefined;
  onPageChange: (page: number) => void;
}

export function TablePagination({
  pagination,
  onPageChange,
}: TablePaginationProps) {
  if (!pagination) return null;

  return (
    <div className="flex items-center justify-between border-t border-border-default px-4 py-3 text-sm text-text-secondary">
      <span>
        Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
        total)
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="rounded-none border-border-default text-text-primary hover:bg-bg-hover cursor-pointer"
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="rounded-none border-border-default text-text-primary hover:bg-bg-hover cursor-pointer"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
