"use client";

import {
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DataPagination,
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
  type RowActionItem,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import { formatDisplayDate } from "@/shared/utils";
import type { WorkspaceListItem } from "../types";
import { DocumentStatusBadge } from "./DocumentStatusBadge";

interface WorkspacesTableProps {
  items: readonly WorkspaceListItem[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery: string;
  hasActiveFilters: boolean;
  sortBy: string;
  sortOrder: "asc" | "desc";
  onSort: (field: string) => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onInspect: (item: WorkspaceListItem) => void;
  onPreviewPdf: (item: WorkspaceListItem) => void;
  onDownloadPdf: (item: WorkspaceListItem) => void;
}

export function WorkspacesTable({
  items,
  pagination,
  isLoading,
  error,
  searchQuery,
  hasActiveFilters,
  sortBy,
  sortOrder,
  onSort,
  onResetFilters,
  onPageChange,
  onLimitChange,
  onInspect,
  onPreviewPdf,
  onDownloadPdf,
}: WorkspacesTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorAlert error={error} title="Unable to load workspaces" />;

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <SortableTableHead
              label="Group"
              field="name"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-[#0F172A]">
              Project Title
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              SRS Status
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Repository
            </TableHead>
            <SortableTableHead
              label="Updated"
              field="submittedAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                {hasActiveFilters ? (
                  <div className="space-y-2">
                    <p>No group workspaces match your current filters.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onResetFilters}
                      className="rounded-none"
                    >
                      Clear filters
                    </Button>
                  </div>
                ) : (
                  "No group workspaces found."
                )}
              </TableCell>
            </TableRow>
          ) : (
            items.map((item) => (
              <TableRow
                key={item.groupId}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="font-medium text-[#0F172A]">
                  <div className="max-w-[11rem] truncate" title={item.groupName}>
                    <SearchHighlight text={item.groupName} query={searchQuery} />
                  </div>
                </TableCell>
                <TableCell className="text-[#334155]">
                  <div
                    className="max-w-[14rem] truncate"
                    title={item.approvedTitle ?? undefined}
                  >
                    <SearchHighlight
                      text={item.approvedTitle ?? "—"}
                      query={searchQuery}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  {item.srsStatus ? (
                    <DocumentStatusBadge status={item.srsStatus} />
                  ) : (
                    <span className="text-xs text-[#64748B]">
                      Not Submitted
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  {item.hasRepository ? (
                    <span className="border border-[#48B5E8] bg-[#EAF7FE] px-2 py-0.5 text-xs font-medium text-[#279FD8]">
                      Linked
                    </span>
                  ) : (
                    <span className="text-xs text-[#64748B]">Not Linked</span>
                  )}
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {formatDisplayDate(item.srsSubmittedAt) || "—"}
                </TableCell>
                <TableCell className="text-right">
                  <RowActionMenu
                    ariaLabel={`Actions for ${item.groupName}`}
                    items={[
                      {
                        label: item.srsStatus ? "Review" : "View",
                        icon: <ClipboardCheck className="size-4" />,
                        onClick: () => onInspect(item),
                      },
                      ...(item.currentVersionId
                        ? [
                            {
                              label: "View PDF",
                              icon: <FileText className="size-4" />,
                              separatorBefore: true,
                              onClick: () => onPreviewPdf(item),
                            },
                            {
                              label: "Download PDF",
                              icon: <Download className="size-4" />,
                              onClick: () => onDownloadPdf(item),
                            },
                          ]
                        : []),
                      ...(item.repositoryUrl
                        ? [
                            {
                              label: "GitHub Repo",
                              icon: <ExternalLink className="size-4" />,
                              separatorBefore: true,
                              onClick: () =>
                                window.open(
                                  item.repositoryUrl!,
                                  "_blank",
                                  "noopener,noreferrer",
                                ),
                            },
                          ]
                        : []),
                    ] satisfies RowActionItem[]}
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <DataPagination
          pagination={pagination}
          label="workspaces"
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      ) : null}
    </div>
  );
}
