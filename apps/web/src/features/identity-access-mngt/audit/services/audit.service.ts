import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib/apiClient";
import type {
  AuditLogDetailResponse,
  AuditLogListResponse,
  ListAuditLogsParams,
} from "../types/audit.types";

function cleanParams(params: ListAuditLogsParams): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};
  if (params.page !== undefined) cleaned.page = params.page;
  if (params.limit !== undefined) cleaned.limit = params.limit;
  if (params.search?.trim()) cleaned.search = params.search.trim();
  if (params.category && params.category !== "ALL") cleaned.category = params.category;
  if (params.entityType && params.entityType !== "ALL") cleaned.entityType = params.entityType;
  if (params.action && params.action !== "ALL") cleaned.action = params.action;
  if (params.from) cleaned.from = params.from;
  if (params.to) cleaned.to = params.to;
  if (params.sortBy) cleaned.sortBy = params.sortBy;
  if (params.sortOrder) cleaned.sortOrder = params.sortOrder;
  return cleaned;
}

export const auditService = {
  async list(params: ListAuditLogsParams): Promise<AuditLogListResponse> {
    const response = await apiClient.get<AuditLogListResponse>(
      API_ENDPOINTS.AUDIT_LOGS.BASE,
      { params: cleanParams(params) },
    );
    return response.data;
  },

  async getById(id: string): Promise<AuditLogDetailResponse> {
    const response = await apiClient.get<AuditLogDetailResponse>(
      API_ENDPOINTS.AUDIT_LOGS.BY_ID(id),
    );
    return response.data;
  },

  async exportCsv(params: ListAuditLogsParams): Promise<Blob> {
    const { page: _p, limit: _l, sortBy: _sb, sortOrder: _so, ...filters } = params;
    void _p;
    void _l;
    void _sb;
    void _so;
    const response = await apiClient.get<Blob>(API_ENDPOINTS.AUDIT_LOGS.EXPORT, {
      params: cleanParams(filters),
      responseType: "blob",
    });
    return response.data;
  },
};
