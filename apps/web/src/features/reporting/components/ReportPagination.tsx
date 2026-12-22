"use client";

import { DataPagination } from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";

interface ReportPaginationProps {
  pagination: PaginationMetadata;
  label?: string;
  onPageChange: (page: number) => void;
  onLimitChange?: ((limit: number) => void) | undefined;
}

export function ReportPagination({
  pagination,
  label = "records",
  onPageChange,
  onLimitChange,
}: ReportPaginationProps) {
  if (pagination.totalPages <= 1 && pagination.total === 0) return null;

  return (
    <DataPagination
      pagination={pagination}
      label={label}
      onPageChange={onPageChange}
      onLimitChange={onLimitChange}
    />
  );
}
