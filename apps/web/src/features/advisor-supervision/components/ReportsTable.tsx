"use client";

import { ClipboardCheck, Eye } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ErrorAlert, RowActionMenu, TableSkeleton } from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type { WeeklyReportSummary } from "../types";
import {
  ProgressBadge,
  ReportStatusBadge,
} from "./SupervisionBadges";

interface ReportsTableProps {
  reports: WeeklyReportSummary[];
  isLoading: boolean;
  error: unknown;
  showAdvisor?: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onOpenReport: (reportId: string) => void;
}

export function ReportsTable({
  reports,
  isLoading,
  error,
  showAdvisor = false,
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
      <div className="border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
        No weekly reports match the current filters.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="border border-[#E2E8F0] bg-white">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
              <TableHead className="font-semibold text-[#0F172A]">Week</TableHead>
              <TableHead className="font-semibold text-[#0F172A]">
                Group
              </TableHead>
              {showAdvisor ? (
                <TableHead className="font-semibold text-[#0F172A]">
                  Advisor
                </TableHead>
              ) : null}
              <TableHead className="font-semibold text-[#0F172A]">
                Status
              </TableHead>
              <TableHead className="font-semibold text-[#0F172A]">
                Progress
              </TableHead>
              <TableHead className="font-semibold text-[#0F172A]">
                Evaluations
              </TableHead>
              <TableHead className="font-semibold text-[#0F172A]">
                Submitted
              </TableHead>
              <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((report) => {
              const isReview = report.status === "SUBMITTED" && showAdvisor;
              return (
                <TableRow
                  key={report.id}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="font-medium text-[#0F172A]">
                    Week {report.reportingWeek}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-[#0F172A]">
                      {report.groupName}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {report.academicCycle.name}
                    </p>
                  </TableCell>
                  {showAdvisor ? (
                    <TableCell className="text-sm text-[#334155]">
                      {report.advisorName}
                    </TableCell>
                  ) : null}
                  <TableCell>
                    <ReportStatusBadge status={report.status} />
                  </TableCell>
                  <TableCell>
                    <ProgressBadge progress={report.overallProgress} />
                  </TableCell>
                  <TableCell className="text-xs text-[#334155]">
                    {report.evaluatedStudents}/{report.totalStudents}
                  </TableCell>
                  <TableCell className="text-xs text-[#334155]">
                    {report.submittedAt
                      ? formatDisplayDate(report.submittedAt)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionMenu
                      ariaLabel={`Actions for Week ${report.reportingWeek} report`}
                      items={[
                        {
                          label: isReview ? "Review Report" : "View Details",
                          icon: isReview ? (
                            <ClipboardCheck className="size-4" />
                          ) : (
                            <Eye className="size-4" />
                          ),
                          onClick: () => onOpenReport(report.id),
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="border border-[#E2E8F0] bg-white px-3 py-1.5 font-medium text-[#334155] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="border border-[#E2E8F0] bg-white px-3 py-1.5 font-medium text-[#334155] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
