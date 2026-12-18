"use client";

import { Eye } from "lucide-react";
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
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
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
  searchQuery?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  canReview: boolean;
  onSort: (field: string) => void;
  onPageChange: (page: number) => void;
  onInspect: (proposal: ProposalDto) => void;
}

export function ProposalsTable({
  proposals,
  pagination,
  isLoading,
  error,
  searchQuery,
  sortBy,
  sortOrder,
  canReview,
  onSort,
  onPageChange,
  onInspect,
}: ProposalsTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorAlert error={error} title="Unable to load proposals" />;

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead className="font-semibold text-[#0F172A]">Group &amp; Student</TableHead>
            <TableHead className="font-semibold text-[#0F172A]">Approved Title</TableHead>
            <TableHead className="font-semibold text-[#0F172A]">Version</TableHead>
            <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
            <SortableTableHead
              label="Submitted"
              field="submittedAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <SortableTableHead
              label="Last Reviewed"
              field="lastReviewedAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="w-28 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {proposals.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-10 text-center text-sm text-[#64748B]">
                No proposals found.
              </TableCell>
            </TableRow>
          ) : (
            proposals.map((proposal) => (
              <TableRow
                key={proposal.id}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell>
                  <div className="font-medium text-[#0F172A]">
                    <SearchHighlight
                      text={
                        proposal.group?.name ??
                        `${proposal.student.firstName} ${proposal.student.lastName}`
                      }
                      query={searchQuery}
                    />
                  </div>
                  <div className="text-xs text-[#64748B]">
                    <SearchHighlight
                      text={`${proposal.student.firstName} ${proposal.student.lastName}${
                        proposal.student.studentId ? ` (${proposal.student.studentId})` : ""
                      }`}
                      query={searchQuery}
                    />
                  </div>
                </TableCell>
                <TableCell className="max-w-xs text-sm text-[#334155]">
                  <SearchHighlight
                    text={proposal.approvedTitle?.title ?? "—"}
                    query={searchQuery}
                  />
                </TableCell>
                <TableCell className="font-mono text-sm text-[#334155]">
                  {proposal.currentVersion ? `v${proposal.currentVersion.versionNumber}` : "—"}
                </TableCell>
                <TableCell>
                  <ProposalStatusBadge status={proposal.status} />
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {formatDisplayDate(proposal.submittedAt)}
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {proposal.lastReviewedAt
                    ? formatDisplayDate(proposal.lastReviewedAt)
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onInspect(proposal)}
                    className="h-8 rounded-none bg-[#48B5E8] px-3 text-xs text-white hover:bg-[#279FD8] cursor-pointer"
                  >
                    <Eye className="size-3.5" />
                    <span>
                      {canReview && proposal.status === "PENDING_REVIEW"
                        ? "Review"
                        : "Inspect"}
                    </span>
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {pagination ? (
        <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-sm text-[#64748B]">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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
