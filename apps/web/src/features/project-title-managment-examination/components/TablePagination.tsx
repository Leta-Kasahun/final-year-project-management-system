"use client";

import type { PaginationMetadata } from "@/shared/types";

export interface TablePaginationProps {
  pagination?: PaginationMetadata | undefined;
  onPageChange: (page: number) => void;
  onLimitChange?: ((limit: number) => void) | undefined;
}


