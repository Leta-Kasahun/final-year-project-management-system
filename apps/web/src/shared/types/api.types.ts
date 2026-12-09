export interface PaginationMetadata {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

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

export interface SelectOption<T = string> {
  readonly label: string;
  readonly value: T;
}
