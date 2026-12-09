import type { PaginationMetadata } from "./pagination.types.js";

export interface ApiResponse<T = unknown> {
  readonly success: boolean;
  readonly message?: string;
  readonly data?: T;
}

export interface PaginatedResponse<T> {
  readonly success: boolean;
  readonly data: readonly T[];
  readonly pagination: PaginationMetadata;
}
