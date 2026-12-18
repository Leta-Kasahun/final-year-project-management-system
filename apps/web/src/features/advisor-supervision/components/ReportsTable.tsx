"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  ErrorAlert,
  SearchHighlight,
  TableSkeleton,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type { WeeklyReportSummary } from "../types";
import { ProgressBadge, ReportStatusBadge } from "./SupervisionBadges";

interface ReportsTableProps {
  reports: WeeklyReportSummary[];
  isLoading: boolean;
  error: unknown;
  showAdvisor?: boolean;
  searchQuery?: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onOpenReport: (reportId: string) => void;
}

function getActionLabel(
  report: WeeklyReportSummary,
  isDepartmentHeadView: boolean,
): string {
  if (isDepartmentHeadView && report.status === "SUBMITTED") {
    return "Review";
  }
  if (!isDepartmentHeadView && report.status === "DRAFT") {
    return "Continue";
  }
  return "View";
}

export function ReportsTable({
  reports,
  isLoading,
  error,
  showAdvisor = false,
  searchQuery = "",
  hasActiveFilters = false,
  onClearFilters,
  page,
  totalPages,
  onPageChange,
  onOpenReport,
}: ReportsTableProps) {
  if (isLoading) {
    return <TableSkeleton rows={5} />;
  }

  if (error) {
    return <ErrorAlert error={error} title="Unable to load weekly reports" />;
  }

  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 border border-border-default bg-bg-surface px-6 py-10 text-center">
        <p className="text-sm text-text-secondary">
          No weekly reports match the current filters.
        </p>
        {hasActiveFilters && onClearFilters ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearFilters}
            className="rounded-none border-border-default bg-bg-surface text-xs text-text-primary hover:bg-bg-hover"
          >
            Clear filters
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto border border-border-default bg-bg-surface">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border-default bg-bg-main/80 hover:bg-bg-main/80">
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Week
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Group
              </TableHead>
              {showAdvisor ? (
                <TableHead className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Advisor
                </TableHead>
              ) : null}
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Status
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Progress
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Evaluations
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Submitted
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wide text-text-secondary">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((report) => {
              const allEvaluated =
                report.totalStudents > 0 &&
                report.evaluatedStudents >= report.totalStudents;
              const actionLabel = getActionLabel(report, showAdvisor);

              return (
                <TableRow
                  key={report.id}
                  className="border-b border-border-default last:border-b-0 hover:bg-bg-hover/60"
                >
                  <TableCell className="font-semibold text-text-primary">
                    Week {report.reportingWeek}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-text-primary">
                      <SearchHighlight
                        text={report.groupName}
                        query={searchQuery}
                      />
                    </p>
                    <p className="text-xs text-text-secondary">
                      {report.academicCycle.name}
                    </p>
                  </TableCell>
                  {showAdvisor ? (
                    <TableCell className="text-sm text-text-body">
                      <SearchHighlight
                        text={report.advisorName}
                        query={searchQuery}
                      />
                    </TableCell>
                  ) : null}
                  <TableCell>
                    <ReportStatusBadge status={report.status} />
                  </TableCell>
                  <TableCell>
                    <ProgressBadge progress={report.overallProgress} />
                  </TableCell>
                  <TableCell className="text-xs">
                    <span
                      className={
                        allEvaluated
                          ? "font-medium text-[#059669]"
                          : "font-medium text-[#3A5578]"
                      }
                    >
                      {report.evaluatedStudents}/{report.totalStudents} evaluated
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    {report.submittedAt
                      ? formatDisplayDate(report.submittedAt)
                      : "Not submitted"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant={
                        actionLabel === "Review" || actionLabel === "Continue"
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() => onOpenReport(report.id)}
                      className={
                        actionLabel === "Review" || actionLabel === "Continue"
                          ? "h-8 rounded-none bg-brand-primary px-3 text-xs font-medium text-white hover:bg-brand-hover"
                          : "h-8 rounded-none border-border-default bg-bg-surface px-3 text-xs font-medium text-text-primary hover:bg-bg-hover"
                      }
                    >
                      {actionLabel}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="h-8 rounded-none border-border-default bg-bg-surface px-3 text-xs text-text-primary hover:bg-bg-hover"
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-8 rounded-none border-border-default bg-bg-surface px-3 text-xs text-text-primary hover:bg-bg-hover"
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
