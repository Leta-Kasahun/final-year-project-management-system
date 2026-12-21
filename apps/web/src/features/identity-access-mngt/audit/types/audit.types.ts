import type { UserRole } from "@/constants";
import type { PaginationMetadata } from "@/shared/types";

export type AuditCategory = "ALL" | "SECURITY" | "WORKFLOW";

export interface AuditActorSummary {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
  readonly role: UserRole;
}

export interface AuditLogItem {
  readonly id: string;
  readonly actorId: string | null;
  readonly actor: AuditActorSummary | null;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string | null;
  readonly metadata: Record<string, unknown> | null;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
  readonly createdAt: string;
}

export interface ListAuditLogsParams {
  readonly page?: number;
  readonly limit?: number;
  readonly search?: string;
  readonly category?: AuditCategory;
  readonly entityType?: string;
  readonly action?: string;
  readonly from?: string;
  readonly to?: string;
  readonly sortBy?: "createdAt" | "action" | "entityType";
  readonly sortOrder?: "asc" | "desc";
}

export interface AuditLogListResponse {
  readonly success: boolean;
  readonly data: readonly AuditLogItem[];
  readonly pagination: PaginationMetadata;
}

export interface AuditLogDetailResponse {
  readonly success: boolean;
  readonly data: AuditLogItem;
}
