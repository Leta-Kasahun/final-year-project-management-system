"use client";

import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib";
import type { PaginationMetadata } from "@/shared/types";

export interface DataPaginationProps {
  pagination: PaginationMetadata;
  onPageChange: (page: number) => void;
  label?: string;
  onLimitChange?: ((limit: number) => void) | undefined;
  pageSizeOptions?: readonly number[] | undefined;
}

type PageToken = number | "ellipsis-left" | "ellipsis-right";

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis-right", totalPages];
  }
  if (currentPage >= totalPages - 3) {
    return [
      1,
      "ellipsis-left",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "ellipsis-left",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-right",
    totalPages,
  ];
}

export function DataPagination({
  pagination,
  onPageChange,
  label = "records",
  onLimitChange,
  pageSizeOptions = [10, 20, 50],
}: DataPaginationProps) {
  const { page, limit, totalPages } = pagination;
  const safeTotalPages = Math.max(1, Math.min(1000, totalPages));
  const tokens = buildPageTokens(page, safeTotalPages);

  return (
    <nav
      aria-label={`${label} pagination`}
      className={cn(
        "flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] bg-white px-4 py-3",
        onLimitChange ? "justify-between" : "justify-end",
      )}
    >
      {onLimitChange ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label="Rows per page"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap border border-[#E2E8F0] bg-white px-2.5 text-xs text-[#334155] transition-colors hover:border-[#48B5E8] hover:bg-[#F0F9FF] hover:text-[#0F172A]"
              >
                <span className="text-[#64748B]">Show</span>
                <span className="font-semibold tabular-nums text-[#0F172A]">
                  {limit}
                </span>
                <ChevronDown className="size-3.5 text-[#64748B]" aria-hidden="true" />
              </button>
            }
          />
          <DropdownMenuContent
            align="start"
            className="min-w-20 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
          >
            {pageSizeOptions.map((size) => {
              const selected = size === limit;
              return (
                <DropdownMenuItem
                  key={size}
                  onClick={() => {
                    if (!selected) onLimitChange(size);
                  }}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 whitespace-nowrap rounded-none px-2.5 py-1.5 text-xs tabular-nums hover:bg-[#F0F9FF]",
                    selected && "bg-[#EAF7FE] font-semibold text-[#279FD8]",
                  )}
                >
                  <span>{size}</span>
                  {selected ? (
                    <Check className="size-3.5 text-[#48B5E8]" aria-hidden="true" />
                  ) : null}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      <div className="inline-flex items-center divide-x divide-[#E2E8F0] border border-[#E2E8F0] bg-white">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex size-8 cursor-pointer items-center justify-center bg-white text-[#334155] transition-colors hover:bg-[#F0F9FF] hover:text-[#0F172A] disabled:pointer-events-none disabled:text-[#94A3B8] disabled:opacity-50"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>

        {tokens.map((token) => {
          if (typeof token !== "number") {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="inline-flex size-8 items-center justify-center bg-white text-xs text-[#64748B]"
              >
                …
              </span>
            );
          }

          const active = token === page;
          return (
            <button
              key={token}
              type="button"
              aria-label={`Page ${token}`}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                if (!active) onPageChange(token);
              }}
              className={cn(
                "inline-flex size-8 cursor-pointer items-center justify-center text-xs tabular-nums transition-colors",
                active
                  ? "bg-[#48B5E8] font-semibold text-white"
                  : "bg-white font-medium text-[#334155] hover:bg-[#F0F9FF] hover:text-[#0F172A]",
              )}
            >
              {token}
            </button>
          );
        })}

        <button
          type="button"
          aria-label="Next page"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex size-8 cursor-pointer items-center justify-center bg-white text-[#334155] transition-colors hover:bg-[#F0F9FF] hover:text-[#0F172A] disabled:pointer-events-none disabled:text-[#94A3B8] disabled:opacity-50"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
