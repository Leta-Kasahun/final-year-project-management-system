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
import {
  DataPagination,
  ErrorAlert,
  RowActionMenu,
  TableSkeleton,
} from "@/shared/components";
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
  limit?: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  onOpenReport: (reportId: string) => void;
}

export function ReportsTable({
  reports,
  isLoading,
  error,
  showAdvisor = false,
  page,
  limit = 10,
  totalPages,
  onPageChange,
  onLimitChange,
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
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-b border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead className="font-semibold text-[#0F172A]">Week</TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Group
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Cycle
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
                  <p
                    className="max-w-[12rem] truncate font-medium text-[#0F172A]"
                    title={report.groupName}
                  >
                    {report.groupName}
                  </p>
                </TableCell>
                <TableCell className="text-[#334155]">
                  <p
                    className="max-w-[11rem] truncate"
                    title={report.academicCycle.name}
                  >
                    {report.academicCycle.name}
                  </p>
                </TableCell>
                {showAdvisor ? (
                  <TableCell className="text-[#334155]">
                    <div
                      className="max-w-[12rem] truncate"
                      title={report.advisorName}
                    >
                      {report.advisorName}
                    </div>
                  </TableCell>
                ) : null}
                <TableCell>
                  <ReportStatusBadge status={report.status} />
                </TableCell>
                <TableCell>
                  <ProgressBadge progress={report.overallProgress} />
                </TableCell>
                <TableCell className="text-sm tabular-nums text-[#334155]">
                  {report.evaluatedStudents}/{report.totalStudents}
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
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

      <DataPagination
        pagination={{
          page,
          limit,
          total: totalPages * limit,
          totalPages,
        }}
        label="reports"
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
      />
    </div>
  );
}
