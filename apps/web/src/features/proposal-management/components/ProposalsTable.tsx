"use client";

import {
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  History,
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
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
  type RowActionItem,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import { formatDisplayDate } from "@/shared/utils";
import type { ProposalDto } from "../types";
import { ProposalStatusBadge } from "./ProposalStatusBadge";

interface ProposalsTableProps {
  proposals: readonly ProposalDto[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery: string;
  hasActiveFilters: boolean;
  sortBy: string;
  sortOrder: "asc" | "desc";
  canReview: boolean;
  onSort: (field: string) => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onInspect: (proposal: ProposalDto) => void;
  onOpenHistory: (proposal: ProposalDto) => void;
  onPreviewPdf: (proposal: ProposalDto) => void;
  onDownloadPdf: (proposal: ProposalDto) => void;
}

export function ProposalsTable({
  proposals,
  pagination,
  isLoading,
  error,
  searchQuery,
  hasActiveFilters,
  sortBy,
  sortOrder,
  canReview,
  onSort,
  onResetFilters,
  onPageChange,
  onInspect,
  onOpenHistory,
  onPreviewPdf,
  onDownloadPdf,
}: ProposalsTableProps) {
  if (isLoading) {
    return <TableSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load proposals" />;
  }

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead className="font-semibold text-[#0F172A]">Group</TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Project Title
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Student
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Version
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Status
            </TableHead>
            <SortableTableHead
              label="Submitted"
              field="submittedAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Reviewed"
              field="lastReviewedAt"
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
          {proposals.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={8}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                {hasActiveFilters ? (
                  <div className="space-y-2">
                    <p>No proposals match your current search or filter.</p>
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
                  "No proposals found."
                )}
              </TableCell>
            </TableRow>
          ) : (
            proposals.map((proposal) => {
              const isReviewable =
                canReview && proposal.status === "PENDING_REVIEW";
              return (
                <TableRow
                  key={proposal.id}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="font-medium text-[#0F172A]">
                    <SearchHighlight
                      text={proposal.group?.name ?? "—"}
                      query={searchQuery}
                    />
                  </TableCell>
                  <TableCell className="max-w-xs text-[#334155]">
                    <SearchHighlight
                      text={proposal.approvedTitle?.title ?? "—"}
                      query={searchQuery}
                    />
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    <SearchHighlight
                      text={`${proposal.student.firstName} ${proposal.student.lastName}`}
                      query={searchQuery}
                    />
                    {proposal.student.studentId ? (
                      <span className="ml-1.5 text-xs text-[#64748B]">
                        ({proposal.student.studentId})
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-[#334155]">
                    {proposal.currentVersion
                      ? `v${proposal.currentVersion.versionNumber}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <ProposalStatusBadge status={proposal.status} />
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDisplayDate(proposal.submittedAt) || "—"}
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {proposal.lastReviewedAt
                      ? formatDisplayDate(proposal.lastReviewedAt)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionMenu
                      ariaLabel={`Actions for ${proposal.group?.name ?? proposal.student.username}`}
                      items={[
                        {
                          label: isReviewable ? "Review" : "View Details",
                          icon: isReviewable ? (
                            <ClipboardCheck className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          ),
                          onClick: () => onInspect(proposal),
                        },
                        {
                          label: "Review History",
                          icon: <History className="size-4" />,
                          onClick: () => onOpenHistory(proposal),
                        },
                        ...(proposal.currentVersion
                          ? [
                              {
                                label: "View PDF",
                                icon: <FileText className="size-4" />,
                                separatorBefore: true,
                                onClick: () => onPreviewPdf(proposal),
                              },
                              {
                                label: "Download PDF",
                                icon: <Download className="size-4" />,
                                onClick: () => onDownloadPdf(proposal),
                              },
                            ]
                          : []),
                      ] satisfies RowActionItem[]}
                    />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-sm text-[#64748B]">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              className="rounded-none border-[#E2E8F0] text-[#0F172A] hover:bg-[#F0F9FF]"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="rounded-none border-[#E2E8F0] text-[#0F172A] hover:bg-[#F0F9FF]"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
