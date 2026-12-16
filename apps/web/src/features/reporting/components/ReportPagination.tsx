"use client";

import { Button } from "@/components/ui/button";
import type { PaginationMetadata } from "@/shared/types";

interface ReportPaginationProps {
  pagination: PaginationMetadata;
  onPageChange: (page: number) => void;
}

export function ReportPagination({
  pagination,
  onPageChange,
}: ReportPaginationProps) {
  if (pagination.totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#E2E8F0] px-4 py-3 text-sm text-[#64748B]">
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
          className="rounded-none border-[#E2E8F0] text-[#0F172A] hover:bg-[#F0F9FF]"
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="rounded-none border-[#E2E8F0] text-[#0F172A] hover:bg-[#F0F9FF]"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
