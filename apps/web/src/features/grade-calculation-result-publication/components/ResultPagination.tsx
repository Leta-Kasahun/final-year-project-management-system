import { Button } from "@/components/ui/button";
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
  const { page, limit, total, totalPages } = pagination;
  const first = total ? (page - 1) * limit + 1 : 0;
  const last = Math.min(page * limit, total);

  return (
    <nav aria-label={`${label} pagination`} className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default p-4">
      <p className="text-sm text-text-body">
        Showing {first}–{last} of {total} {label}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {onLimitChange && (
          <label className="flex items-center gap-2">
            Rows per page
            <select
              className="h-8 border border-border-default bg-bg-surface px-2 focus-visible:outline-2"
              value={limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
            >
              {[2, 5, 10, 25, 50].map((size) => <option key={size}>{size}</option>)}
            </select>
          </label>
        )}
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </Button>
        <span className="text-sm tabular-nums">Page {page} of {totalPages}</span>
        <Button variant="outline" size="sm" disabled={page >= Math.min(1000, totalPages)} onClick={() => onPageChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}
