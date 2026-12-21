"use client";

import { Check, Columns3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib";
import type { DepartmentOverview } from "../types/reporting.types";

export type OverviewColumnKey = "category" | "count" | "share" | "details";

export type OverviewColumnsVisibility = Record<OverviewColumnKey, boolean>;

export const DEFAULT_OVERVIEW_COLUMNS: OverviewColumnsVisibility = {
  category: true,
  count: true,
  share: true,
  details: true,
};

const COLUMN_OPTIONS: readonly {
  key: OverviewColumnKey;
  label: string;
}[] = [
  { key: "category", label: "Category" },
  { key: "count", label: "Count" },
  { key: "share", label: "Share (%)" },
  { key: "details", label: "Summary / Bar" },
];

function computeShare(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function OverviewColumnMenu({
  visibleColumns,
  onToggleColumn,
}: {
  visibleColumns: OverviewColumnsVisibility;
  onToggleColumn: (key: OverviewColumnKey) => void;
}) {
  const activeCount = COLUMN_OPTIONS.filter((col) => visibleColumns[col.key]).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="h-10 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#334155] hover:bg-[#F0F9FF] hover:text-[#0F172A]"
          >
            <Columns3 className="size-4 shrink-0" />
            <span>
              Columns ({activeCount}/{COLUMN_OPTIONS.length})
            </span>
          </Button>
        }
      />

      <DropdownMenuContent
        align="end"
        className="w-52 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
      >
        <div className="mb-1 border-b border-[#E2E8F0] px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
          Visible Columns
        </div>
        {COLUMN_OPTIONS.map((column) => {
          const checked = visibleColumns[column.key];
          return (
            <button
              key={column.key}
              type="button"
              role="menuitemcheckbox"
              aria-checked={checked}
              onClick={() => onToggleColumn(column.key)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left text-sm transition-colors hover:bg-[#F0F9FF]",
                checked && "bg-[#EAF7FE]/60 font-medium text-[#0F172A]",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center border transition-colors",
                  checked
                    ? "border-[#48B5E8] bg-[#48B5E8] text-white"
                    : "border-[#CBD5E1] bg-white",
                )}
              >
                {checked ? <Check className="size-3 stroke-[2.5]" /> : null}
              </span>
              <span>{column.label}</span>
            </button>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DepartmentOverviewReportTables({
  data,
  visibleColumns,
}: {
  data: DepartmentOverview;
  visibleColumns: OverviewColumnsVisibility;
}) {
  const activeShare = computeShare(data.totals.activeGroups, data.totals.groups);
  const approvedCount = data.submissionsByStatus.APPROVED;
  const approvalShare = computeShare(approvedCount, data.totals.submissions);
  const reviewedCount = data.progressReportsByStatus.REVIEWED;
  const reviewedShare = computeShare(reviewedCount, data.totals.progressReports);

  const summaryRows = [
    {
      metric: "Project Groups",
      category: "Academic",
      count: data.totals.groups,
      share: "—",
      details: "Total registered project groups",
    },
    {
      metric: "Active Groups",
      category: "Academic",
      count: data.totals.activeGroups,
      share: `${activeShare}%`,
      details: `${data.totals.activeGroups} of ${data.totals.groups} groups active`,
    },
    {
      metric: "Students in Groups",
      category: "Academic",
      count: data.totals.students,
      share: "—",
      details: "Students assigned to project teams",
    },
    {
      metric: "Assigned Advisors",
      category: "Supervision",
      count: data.totals.advisors,
      share: "—",
      details: "Advisors supervising project groups",
    },
    {
      metric: "Workflow Submissions",
      category: "Workflow",
      count: data.totals.submissions,
      share: `${approvalShare}%`,
      details: `${approvedCount} approved across title, proposal, and SRS`,
    },
    {
      metric: "Weekly Progress Reports",
      category: "Supervision",
      count: data.totals.progressReports,
      share: `${reviewedShare}%`,
      details: `${reviewedCount} reviewed by department head`,
    },
  ];

  const statusRows = [
    {
      status: "Approved",
      category: "Workflow Submissions",
      count: data.submissionsByStatus.APPROVED,
      total: data.totals.submissions,
    },
    {
      status: "Submitted",
      category: "Workflow Submissions",
      count: data.submissionsByStatus.SUBMITTED,
      total: data.totals.submissions,
    },
    {
      status: "Under Review",
      category: "Workflow Submissions",
      count: data.submissionsByStatus.UNDER_REVIEW,
      total: data.totals.submissions,
    },
    {
      status: "Revision Required",
      category: "Workflow Submissions",
      count: data.submissionsByStatus.REVISION_REQUIRED,
      total: data.totals.submissions,
    },
    {
      status: "Draft",
      category: "Workflow Submissions",
      count: data.submissionsByStatus.DRAFT,
      total: data.totals.submissions,
    },
    {
      status: "Rejected",
      category: "Workflow Submissions",
      count: data.submissionsByStatus.REJECTED,
      total: data.totals.submissions,
    },
    {
      status: "Reviewed",
      category: "Weekly Progress Reports",
      count: data.progressReportsByStatus.REVIEWED,
      total: data.totals.progressReports,
    },
    {
      status: "Submitted",
      category: "Weekly Progress Reports",
      count: data.progressReportsByStatus.SUBMITTED,
      total: data.totals.progressReports,
    },
    {
      status: "Draft",
      category: "Weekly Progress Reports",
      count: data.progressReportsByStatus.DRAFT,
      total: data.totals.progressReports,
    },
  ];

  return (
    <div className="space-y-4">
      <section className="border border-[#E2E8F0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Department Summary Metrics
          </h2>
          <span className="text-xs tabular-nums text-[#64748B]">
            {data.totals.groups} groups · {data.totals.students} students ·{" "}
            {data.totals.advisors} advisors
          </span>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
              <TableHead className="font-semibold text-[#0F172A]">
                Metric
              </TableHead>
              {visibleColumns.category ? (
                <TableHead className="font-semibold text-[#0F172A]">
                  Category
                </TableHead>
              ) : null}
              {visibleColumns.count ? (
                <TableHead className="text-right font-semibold text-[#0F172A]">
                  Count
                </TableHead>
              ) : null}
              {visibleColumns.share ? (
                <TableHead className="text-right font-semibold text-[#0F172A]">
                  Rate / Share
                </TableHead>
              ) : null}
              {visibleColumns.details ? (
                <TableHead className="font-semibold text-[#0F172A]">
                  Notes
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {summaryRows.map((row) => (
              <TableRow
                key={row.metric}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="font-medium text-[#0F172A]">
                  {row.metric}
                </TableCell>
                {visibleColumns.category ? (
                  <TableCell className="text-[#334155]">
                    {row.category}
                  </TableCell>
                ) : null}
                {visibleColumns.count ? (
                  <TableCell className="text-right font-semibold tabular-nums text-[#0F172A]">
                    {row.count}
                  </TableCell>
                ) : null}
                {visibleColumns.share ? (
                  <TableCell className="text-right tabular-nums text-[#334155]">
                    {row.share}
                  </TableCell>
                ) : null}
                {visibleColumns.details ? (
                  <TableCell className="text-xs text-[#64748B]">
                    {row.details}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="border border-[#E2E8F0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Submission &amp; Progress Status Breakdown
          </h2>
          <span className="text-xs tabular-nums text-[#64748B]">
            {data.totals.submissions} submissions · {data.totals.progressReports}{" "}
            weekly reports
          </span>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
              <TableHead className="font-semibold text-[#0F172A]">
                Status
              </TableHead>
              {visibleColumns.category ? (
                <TableHead className="font-semibold text-[#0F172A]">
                  Category
                </TableHead>
              ) : null}
              {visibleColumns.count ? (
                <TableHead className="text-right font-semibold text-[#0F172A]">
                  Count
                </TableHead>
              ) : null}
              {visibleColumns.share ? (
                <TableHead className="text-right font-semibold text-[#0F172A]">
                  Share
                </TableHead>
              ) : null}
              {visibleColumns.details ? (
                <TableHead className="w-48 font-semibold text-[#0F172A]">
                  Distribution
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {statusRows.map((row) => {
              const pct = computeShare(row.count, row.total);
              return (
                <TableRow
                  key={`${row.category}-${row.status}`}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="font-medium text-[#0F172A]">
                    {row.status}
                  </TableCell>
                  {visibleColumns.category ? (
                    <TableCell className="text-[#334155]">
                      {row.category}
                    </TableCell>
                  ) : null}
                  {visibleColumns.count ? (
                    <TableCell className="text-right font-semibold tabular-nums text-[#0F172A]">
                      {row.count}
                    </TableCell>
                  ) : null}
                  {visibleColumns.share ? (
                    <TableCell className="text-right tabular-nums text-[#334155]">
                      {pct}%
                    </TableCell>
                  ) : null}
                  {visibleColumns.details ? (
                    <TableCell>
                      <div
                        className="h-2 w-full bg-[#F2F2F2]"
                        role="meter"
                        aria-label={`${row.category} ${row.status}`}
                        aria-valuemin={0}
                        aria-valuemax={Math.max(row.total, 1)}
                        aria-valuenow={row.count}
                      >
                        <div
                          className="h-full bg-[#48B5E8]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
