"use client";

import { ClipboardEdit, Eye } from "lucide-react";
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
import type { DefenseSummaryItem } from "../types";
import { DefenseStatusBadge } from "./DefenseStatusBadge";

interface DefensesTableProps {
  defenses: readonly DefenseSummaryItem[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  canGrade: boolean;
  onSort: (field: string) => void;
  onPageChange: (page: number) => void;
  onOpenDefense: (defenseId: string) => void;
}

export function DefensesTable({
  defenses,
  pagination,
  isLoading,
  error,
  searchQuery,
  sortBy,
  sortOrder,
  canGrade,
  onSort,
  onPageChange,
  onOpenDefense,
}: DefensesTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) {
    return <ErrorAlert error={error} title="Unable to load defense records" />;
  }

  return (
    <div className="border border-border-default bg-bg-surface">
      <Table>
        <TableHeader>
          <TableRow className="border-border-default bg-secondary hover:bg-secondary">
            <TableHead className="font-semibold text-text-primary">
              Group &amp; Approved Project
            </TableHead>
            <SortableTableHead
              label="Defense Date"
              field="defenseDate"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-text-primary">
              Venue / Examiner
            </TableHead>
            <SortableTableHead
              label="Status"
              field="status"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead className="font-semibold text-text-primary">
              Grading Progress
            </TableHead>
            <TableHead className="text-right font-semibold text-text-primary">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {defenses.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-10 text-center text-sm text-text-secondary"
              >
                No final defense records found.
              </TableCell>
            </TableRow>
          ) : (
            defenses.map((defense) => (
              <TableRow
                key={defense.id}
                className="border-border-default hover:bg-bg-hover"
              >
                <TableCell className="max-w-xs">
                  <div className="font-medium text-text-primary">
                    <SearchHighlight
                      text={defense.groupName}
                      query={searchQuery}
                    />
                  </div>
                  <div className="truncate text-xs text-text-body">
                    {defense.approvedTitle ? (
                      <SearchHighlight
                        text={defense.approvedTitle.title}
                        query={searchQuery}
                      />
                    ) : (
                      "Approved title not linked"
                    )}
                  </div>
                  <span className="text-xs text-text-secondary">
                    {defense.academicCycle.name}
                  </span>
                </TableCell>

                <TableCell className="text-sm text-text-body">
                  {defense.defenseDate
                    ? formatDisplayDate(defense.defenseDate)
                    : "Not scheduled"}
                </TableCell>

                <TableCell className="text-sm">
                  <div className="text-text-primary">
                    {defense.venue ?? "TBD"}
                  </div>
                  <div className="text-xs text-text-secondary">
                    {defense.examiner
                      ? `${defense.examiner.firstName} ${defense.examiner.lastName}`
                      : "Unassigned"}
                  </div>
                </TableCell>

                <TableCell>
                  <DefenseStatusBadge kind="defense" status={defense.status} />
                </TableCell>

                <TableCell className="text-sm text-text-body">
                  <span className="font-medium text-text-primary">
                    {defense.submittedGradesCount}
                  </span>{" "}
                  / {defense.memberCount} submitted
                </TableCell>

                <TableCell className="text-right">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onOpenDefense(defense.id)}
                    className="h-8 rounded-none bg-brand-primary px-3 text-white hover:bg-brand-hover cursor-pointer"
                  >
                    {canGrade ? (
                      <ClipboardEdit className="size-3.5" />
                    ) : (
                      <Eye className="size-3.5" />
                    )}
                    <span>
                      {canGrade
                        ? defense.status === "COMPLETED"
                          ? "View Grades"
                          : "Examine & Grade"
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
        <div className="flex items-center justify-between border-t border-border-default px-4 py-3 text-sm text-text-secondary">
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
              className="rounded-none border-border-default text-text-primary hover:bg-bg-hover cursor-pointer"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              className="rounded-none border-border-default text-text-primary hover:bg-bg-hover cursor-pointer"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
