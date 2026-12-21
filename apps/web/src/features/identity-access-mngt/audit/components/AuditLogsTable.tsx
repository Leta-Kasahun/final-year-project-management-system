"use client";

import { useEffect, useRef } from "react";
import { Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE_LABELS } from "@/constants";
import {
  EmptyState,
  ErrorAlert,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import { formatDateTime } from "@/shared/utils/date.util";
import type { AuditLogItem } from "../types/audit.types";
import {
  formatActorInitials,
  formatAuditAction,
  formatAuditTargetSummary,
  formatEntityTypeLabel,
  formatIpAddress,
  getAuditActionTone,
} from "../utils/audit-format";

interface AuditLogsTableProps {
  readonly logs: readonly AuditLogItem[];
  readonly totalCount: number;
  readonly isLoading: boolean;
  readonly hasNextPage: boolean;
  readonly isFetchingNextPage: boolean;
  readonly onLoadMore: () => void;
  readonly error: unknown;
  readonly searchQuery: string;
  readonly sortBy: string;
  readonly sortOrder: "asc" | "desc";
  readonly onSort: (field: string) => void;
  readonly onInspect: (log: AuditLogItem) => void;
}

const TONE_BADGE = {
  danger: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
  info: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  neutral: "border-[#E2E8F0] bg-[#F2F2F2] text-[#334155]",
} as const;

export function AuditLogsTable({
  logs,
  totalCount,
  isLoading,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  error,
  searchQuery,
  sortBy,
  sortOrder,
  onSort,
  onInspect,
}: AuditLogsTableProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return undefined;
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: "200px", threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  if (isLoading) return <TableSkeleton rows={8} />;

  if (error) {
    return <ErrorAlert error={error} title="Unable to load audit logs" />;
  }

  if (logs.length === 0) {
    return (
      <EmptyState
        title="No audit events found"
        description="No recorded events match your current filters."
      />
    );
  }

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <SortableTableHead
              label="Time"
              field="createdAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">Actor</TableHead>
            <SortableTableHead
              label="Event"
              field="action"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Module"
              field="entityType"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">Target</TableHead>
            <TableHead className="font-semibold text-[#0F172A]">IP</TableHead>
            <TableHead className="text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => {
            const tone = getAuditActionTone(log.action);
            return (
              <TableRow key={log.id} className="hover:bg-[#F0F9FF]">
                <TableCell className="whitespace-nowrap text-xs text-[#64748B]">
                  {formatDateTime(log.createdAt)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <span
                      data-circular="true"
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#3A5578] text-[10px] font-semibold text-white"
                    >
                      {formatActorInitials(log.actor)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#0F172A]">
                        <SearchHighlight
                          text={
                            log.actor
                              ? `${log.actor.firstName} ${log.actor.lastName}`
                              : "System"
                          }
                          query={searchQuery}
                        />
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {log.actor ? ROLE_LABELS[log.actor.role] : "Automated"}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_BADGE[tone]}`}
                  >
                    {formatAuditAction(log.action)}
                  </span>
                </TableCell>
                <TableCell className="text-xs font-medium text-[#334155]">
                  {formatEntityTypeLabel(log.entityType)}
                </TableCell>
                <TableCell className="max-w-[200px] truncate text-xs text-[#334155]">
                  <SearchHighlight
                    text={formatAuditTargetSummary(log)}
                    query={searchQuery}
                  />
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs text-[#64748B]">
                  <SearchHighlight
                    text={formatIpAddress(log.ipAddress)}
                    query={searchQuery}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onInspect(log)}
                    className="border-[#E2E8F0] text-xs text-[#3A5578]"
                  >
                    <Eye className="size-3.5" />
                    <span>Inspect</span>
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div
        ref={sentinelRef}
        className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#64748B]"
      >
        <span>
          Showing {logs.length} of {totalCount} event(s)
        </span>
        {isFetchingNextPage ? (
          <span className="inline-flex items-center gap-1.5 text-[#3A5578]">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            <span>Loading more...</span>
          </span>
        ) : hasNextPage ? (
          <span>Scroll down to load more</span>
        ) : (
          <span>All matching events loaded</span>
        )}
      </div>
    </div>
  );
}
