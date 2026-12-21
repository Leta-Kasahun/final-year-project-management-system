"use client";

import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { getFriendlyErrorMessage, notify, triggerBlobDownload } from "@/shared/utils";
import { auditService } from "../services/audit.service";
import type { ListAuditLogsParams } from "../types/audit.types";

export const AUDIT_QUERY_KEYS = {
  all: ["audit-logs"] as const,
  list: (params: ListAuditLogsParams) =>
    [...AUDIT_QUERY_KEYS.all, "list", params] as const,
  infinite: (filters: Omit<ListAuditLogsParams, "page">) =>
    [...AUDIT_QUERY_KEYS.all, "infinite", filters] as const,
  detail: (id: string) => [...AUDIT_QUERY_KEYS.all, "detail", id] as const,
};

export function useAuditLogs(params: ListAuditLogsParams, enabled = true) {
  return useQuery({
    queryKey: AUDIT_QUERY_KEYS.list(params),
    queryFn: () => auditService.list(params),
    enabled,
    placeholderData: (prev) => prev,
  });
}

export function useInfiniteAuditLogs(
  filters: Omit<ListAuditLogsParams, "page">,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: AUDIT_QUERY_KEYS.infinite(filters),
    queryFn: ({ pageParam }) =>
      auditService.list({
        ...filters,
        page: pageParam,
        limit: filters.limit ?? 10,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    enabled,
  });
}

export function useAuditLogDetail(id: string | null, enabled = true) {
  return useQuery({
    queryKey: AUDIT_QUERY_KEYS.detail(id ?? "none"),
    queryFn: () => auditService.getById(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useExportAuditLogs() {
  return useMutation({
    mutationFn: (params: ListAuditLogsParams) => auditService.exportCsv(params),
    onSuccess: (blob) => {
      triggerBlobDownload(blob, "audit-logs.csv");
      notify.success("Audit logs exported.");
    },
    onError: (error) => {
      notify.error(getFriendlyErrorMessage(error, "Unable to export audit logs."));
    },
  });
}
