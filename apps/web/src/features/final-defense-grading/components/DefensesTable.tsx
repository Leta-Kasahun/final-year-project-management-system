"use client";

import { CalendarClock, ClipboardEdit, Eye } from "lucide-react";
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
  EmptyState,
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  SortableTableHead,
  TableSkeleton,
} from "@/shared/components";
import type { PaginationMetadata } from "@/shared/types";
import type { DefenseSummaryItem } from "../types";
import { DefenseStatusBadge } from "./DefenseStatusBadge";

interface DefensesTableProps {
  defenses: readonly DefenseSummaryItem[];
  pagination?: PaginationMetadata | undefined;
  isLoading: boolean;
  error: unknown;
  searchQuery?: string;
  hasActiveFilters: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  canGrade: boolean;
  onSort: (field: string) => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onClearFilters: () => void;
  onCreateNew: () => void;
  onOpenDefense: (defenseId: string) => void;
}

function formatDateParts(iso: string | null): { date: string; time: string } | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return {
    date: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsed),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(parsed),
  };
}

export function DefensesTable({
  defenses,
  pagination,
  isLoading,
  error,
  searchQuery,
  hasActiveFilters,
  sortBy,
  sortOrder,
  canGrade,
  onSort,
  onPageChange,
  onLimitChange,
  onClearFilters,
  onCreateNew,
  onOpenDefense,
}: DefensesTableProps) {
  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) {
    return <ErrorAlert error={error} title="Unable to load defense records" />;
  }

  if (defenses.length === 0) {
    return (
      <EmptyState
        icon={CalendarClock}
        title={
          hasActiveFilters
            ? "No defenses match your filters"
            : "No final defense records yet"
        }
        description={
          hasActiveFilters
            ? "Try adjusting your search, status, or examiner filter."
            : "Create a defense record for an eligible group with an approved title to begin scheduling."
        }
        action={
          hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              onClick={onClearFilters}
              className="rounded-none border-border-default text-text-primary hover:bg-bg-hover"
            >
              Clear filters
            </Button>
          ) : (
            <Button
              type="button"
              onClick={onCreateNew}
              className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
            >
              New Defense Record
            </Button>
          )
        }
      />
    );
  }

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table
        className="min-w-[46rem]"
        aria-label="Final defense records"
        containerProps={{
          role: "region",
          "aria-label": "Scrollable final defense records table",
          tabIndex: 0,
          className: "focus-visible:outline-2 focus-visible:outline-ring",
        }}
      >
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead scope="col" className="font-semibold text-[#0F172A]">
              Group
            </TableHead>
            <TableHead scope="col" className="font-semibold text-[#0F172A]">
              Approved Title
            </TableHead>
            <SortableTableHead
              label="Schedule"
              field="defenseDate"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead scope="col" className="font-semibold text-[#0F172A]">
              Venue
            </TableHead>
            <TableHead scope="col" className="font-semibold text-[#0F172A]">
              Examiner
            </TableHead>
            <SortableTableHead
              label="Status"
              field="status"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead scope="col" className="font-semibold text-[#0F172A]">
              Grading
            </TableHead>
            <TableHead scope="col" className="w-16 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {defenses.map((defense) => {
            const schedule = formatDateParts(defense.defenseDate);
            const pct =
              defense.memberCount > 0
                ? Math.round(
                    (defense.submittedGradesCount / defense.memberCount) * 100,
                  )
                : 0;

            return (
              <TableRow
                key={defense.id}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="align-top">
                  <button
                    type="button"
                    onClick={() => onOpenDefense(defense.id)}
                    className="block max-w-[10rem] truncate cursor-pointer text-left text-sm font-medium text-[#0F172A] transition-colors hover:text-[#279FD8] focus-visible:outline-2 focus-visible:outline-ring"
                    title={defense.groupName}
                  >
                    <SearchHighlight
                      text={defense.groupName}
                      query={searchQuery}
                    />
                  </button>
                </TableCell>

                <TableCell className="align-top text-[#334155]">
                  <p
                    className="max-w-[13rem] truncate text-sm"
                    title={defense.approvedTitle?.title}
                  >
                    {defense.approvedTitle ? (
                      <SearchHighlight
                        text={defense.approvedTitle.title}
                        query={searchQuery}
                      />
                    ) : (
                      <span className="text-[#64748B]">No title linked</span>
                    )}
                  </p>
                </TableCell>

                <TableCell className="whitespace-nowrap align-top">
                  {schedule ? (
                    <>
                      <div className="text-sm text-[#334155] tabular-nums">
                        {schedule.date}
                      </div>
                      <div className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                        {schedule.time}
                      </div>
                    </>
                  ) : (
                    <span className="text-sm text-[#64748B]">
                      Not scheduled
                    </span>
                  )}
                </TableCell>

                <TableCell className="align-top">
                  <div
                    className="max-w-[9rem] truncate text-sm text-[#334155]"
                    title={defense.venue ?? "TBD"}
                  >
                    {defense.venue ?? "TBD"}
                  </div>
                </TableCell>

                <TableCell className="align-top">
                  <div
                    className={
                      defense.examiner
                        ? "max-w-[10rem] truncate text-sm text-[#334155]"
                        : "max-w-[10rem] truncate text-sm text-[#DC2626]"
                    }
                    title={
                      defense.examiner
                        ? `${defense.examiner.firstName} ${defense.examiner.lastName}`
                        : "Unassigned"
                    }
                  >
                    {defense.examiner
                      ? `${defense.examiner.firstName} ${defense.examiner.lastName}`
                      : "Unassigned"}
                  </div>
                </TableCell>

                <TableCell className="align-top">
                  <DefenseStatusBadge kind="defense" status={defense.status} />
                </TableCell>

                <TableCell className="w-32 align-top">
                  <div className="text-sm tabular-nums text-[#334155]">
                    <span className="font-medium text-[#0F172A]">
                      {defense.submittedGradesCount}
                    </span>
                    <span className="text-[#64748B]">
                      {" "}
                      / {defense.memberCount} graded
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-1.5 w-full bg-[#F2F2F2]"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Grading progress for ${defense.groupName}`}
                  >
                    <div
                      className="h-full bg-[#48B5E8] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </TableCell>

                <TableCell className="text-right align-top">
                  <RowActionMenu
                    ariaLabel={`Actions for ${defense.groupName}`}
                    items={[
                      {
                        label: canGrade
                          ? defense.status === "COMPLETED"
                            ? "View Grades"
                            : "Examine & Grade"
                          : "Inspect",
                        icon: canGrade ? (
                          <ClipboardEdit className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        ),
                        onClick: () => onOpenDefense(defense.id),
                      },
                    ]}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {pagination ? (
        <DataPagination
          pagination={pagination}
          label="defenses"
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      ) : null}
    </div>
  );
}
