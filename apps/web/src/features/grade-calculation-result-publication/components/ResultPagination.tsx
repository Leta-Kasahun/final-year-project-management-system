import { DataPagination } from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";

export function ResultPagination({
  pagination,
  onPageChange,
  label,
  onLimitChange,
}: {
  pagination: PaginationMetadata;
  onPageChange: (page: number) => void;
  label: string;
  onLimitChange?: (limit: number) => void;
}) {
  return (
    <DataPagination
      pagination={pagination}
      onPageChange={onPageChange}
      label={label}
      onLimitChange={onLimitChange}
    />
  );
}
