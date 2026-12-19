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
    <div className="border border-border-default bg-bg-surface">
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
          <TableRow className="border-border-default bg-secondary hover:bg-secondary">
            <TableHead scope="col" className="px-4 py-3 font-semibold text-text-primary">
              Group &amp; Project
            </TableHead>
            <SortableTableHead
              label="Schedule"
              field="defenseDate"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead scope="col" className="px-4 py-3 font-semibold text-text-primary">
              Venue &amp; Examiner
            </TableHead>
            <SortableTableHead
              label="Status"
              field="status"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSort={onSort}
            />
            <TableHead scope="col" className="px-4 py-3 font-semibold text-text-primary">
              Grading
            </TableHead>
            <TableHead scope="col" className="px-4 py-3 text-right font-semibold text-text-primary">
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
                className="border-border-default hover:bg-bg-hover"
              >
                <TableCell className="max-w-[18rem] px-4 py-3.5 align-top">
                  <button
                    type="button"
                    onClick={() => onOpenDefense(defense.id)}
                    className="cursor-pointer text-left text-sm font-medium text-text-primary hover:text-brand-hover hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <SearchHighlight
                      text={defense.groupName}
                      query={searchQuery}
                    />
                  </button>
                  <p
                    className="mt-0.5 truncate text-xs text-text-secondary"
                    title={defense.approvedTitle?.title}
                  >
                    {defense.approvedTitle ? (
                      <SearchHighlight
                        text={defense.approvedTitle.title}
                        query={searchQuery}
                      />
                    ) : (
                      "No title linked"
                    )}
                  </p>
                </TableCell>

                <TableCell className="whitespace-nowrap px-4 py-3.5 align-top">
                  {schedule ? (
                    <>
                      <div className="text-sm text-text-primary tabular-nums">
                        {schedule.date}
                      </div>
                      <div className="mt-0.5 text-xs text-text-secondary tabular-nums">
                        {schedule.time}
                      </div>
                    </>
                  ) : (
                    <span className="text-xs font-medium text-text-error">
                      Not scheduled
                    </span>
                  )}
                </TableCell>

                <TableCell className="px-4 py-3.5 align-top">
                  <div className="text-sm text-text-primary">
                    {defense.venue ?? "TBD"}
                  </div>
                  <div
                    className={
                      defense.examiner
                        ? "mt-0.5 text-xs text-text-secondary"
                        : "mt-0.5 text-xs font-medium text-text-error"
                    }
                  >
                    {defense.examiner
                      ? `${defense.examiner.firstName} ${defense.examiner.lastName}`
                      : "Unassigned"}
                  </div>
                </TableCell>

                <TableCell className="px-4 py-3.5 align-top">
                  <DefenseStatusBadge kind="defense" status={defense.status} />
                </TableCell>

                <TableCell className="w-32 px-4 py-3.5 align-top">
                  <div className="text-xs tabular-nums text-text-primary">
                    <span className="font-semibold">
                      {defense.submittedGradesCount}
                    </span>
                    <span className="text-text-secondary">
                      {" "}
                      / {defense.memberCount} graded
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-1.5 w-full bg-bg-main"
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Grading progress for ${defense.groupName}`}
                  >
                    <div
                      className="h-full bg-brand-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </TableCell>

                <TableCell className="px-4 py-3.5 text-right align-top">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onOpenDefense(defense.id)}
                    className="h-8 cursor-pointer rounded-none bg-brand-primary px-3 text-white hover:bg-brand-hover"
                  >
                    {canGrade ? (
                      <ClipboardEdit className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-3.5" aria-hidden="true" />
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
