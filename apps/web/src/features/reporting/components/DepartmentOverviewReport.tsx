"use client";

import { useState } from "react";
import {
  CheckCircle2,
  FileCheck2,
  FolderKanban,
  NotebookPen,
  UserRound,
  Users,
} from "lucide-react";
import {
  BarList,
  ChartCard,
  DonutChart,
  KpiCard,
  KpiGrid,
  PageHeader,
  type DashboardSeriesItem,
} from "@/shared/components";
import { useDepartmentOverview } from "../hooks/use-reporting";
import type { ReportingFilters } from "../types/reporting.types";
import {
  DEFAULT_OVERVIEW_COLUMNS,
  DepartmentOverviewReportTables,
  OverviewColumnMenu,
  type OverviewColumnKey,
  type OverviewColumnsVisibility,
} from "./DepartmentOverviewReportTables";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportPanel } from "./ReportPanel";

function computeShare(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export function DepartmentOverviewReport({
  showFilters = true,
}: {
  showFilters?: boolean;
}) {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const [visibleColumns, setVisibleColumns] =
    useState<OverviewColumnsVisibility>(DEFAULT_OVERVIEW_COLUMNS);
  const report = useDepartmentOverview(filters);
  const data = report.data;

  const toggleColumn = (key: OverviewColumnKey) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const submissionItems: DashboardSeriesItem[] = data
    ? [
        {
          key: "APPROVED",
          label: "Approved",
          value: data.submissionsByStatus.APPROVED,
          color: "#48B5E8",
        },
        {
          key: "SUBMITTED",
          label: "Submitted",
          value: data.submissionsByStatus.SUBMITTED,
          color: "#3A5578",
        },
        {
          key: "UNDER_REVIEW",
          label: "Under Review",
          value: data.submissionsByStatus.UNDER_REVIEW,
          color: "#279FD8",
        },
        {
          key: "REVISION_REQUIRED",
          label: "Revision Required",
          value: data.submissionsByStatus.REVISION_REQUIRED,
          color: "#64748B",
        },
        {
          key: "DRAFT",
          label: "Draft",
          value: data.submissionsByStatus.DRAFT,
          color: "#94A3B8",
        },
        {
          key: "REJECTED",
          label: "Rejected",
          value: data.submissionsByStatus.REJECTED,
          color: "#DC2626",
        },
      ]
    : [];

  const progressItems: DashboardSeriesItem[] = data
    ? [
        {
          key: "REVIEWED",
          label: "Reviewed",
          value: data.progressReportsByStatus.REVIEWED,
          color: "#48B5E8",
        },
        {
          key: "SUBMITTED",
          label: "Submitted",
          value: data.progressReportsByStatus.SUBMITTED,
          color: "#3A5578",
        },
        {
          key: "DRAFT",
          label: "Draft",
          value: data.progressReportsByStatus.DRAFT,
          color: "#94A3B8",
        },
      ]
    : [];

  const activeShare = data
    ? computeShare(data.totals.activeGroups, data.totals.groups)
    : 0;
  const approvedCount = data?.submissionsByStatus.APPROVED ?? 0;
  const approvalShare = data
    ? computeShare(approvedCount, data.totals.submissions)
    : 0;
  const reviewedCount = data?.progressReportsByStatus.REVIEWED ?? 0;
  const reviewedShare = data
    ? computeShare(reviewedCount, data.totals.progressReports)
    : 0;

  return (
    <div className="space-y-4">
      {showFilters ? (
        <>
          <PageHeader
            title="Department Overview"
            description="Department-wide totals, workflow submissions, and weekly progress report breakdowns."
          />
          <ReportFilterBar
            filters={filters}
            onChange={setFilters}
            actions={
              <>
                <OverviewColumnMenu
                  visibleColumns={visibleColumns}
                  onToggleColumn={toggleColumn}
                />
                <ReportExportButtons
                  report="department-overview"
                  filters={filters}
                />
              </>
            }
          />
        </>
      ) : null}

      <ReportPanel isLoading={report.isLoading} error={report.error}>
        {data ? (
          showFilters ? (
            <DepartmentOverviewReportTables
              data={data}
              visibleColumns={visibleColumns}
            />
          ) : (
            <div className="space-y-4">
              <KpiGrid>
                <KpiCard
                  label="Project Groups"
                  value={data.totals.groups}
                  icon={FolderKanban}
                  tone="secondary"
                />
                <KpiCard
                  label="Active Groups"
                  value={data.totals.activeGroups}
                  icon={CheckCircle2}
                  tone="primary"
                  progress={activeShare}
                  hint={`${activeShare}% of total groups`}
                />
                <KpiCard
                  label="Students in Groups"
                  value={data.totals.students}
                  icon={Users}
                  tone="primary"
                />
                <KpiCard
                  label="Assigned Advisors"
                  value={data.totals.advisors}
                  icon={UserRound}
                  tone="neutral"
                />
                <KpiCard
                  label="Submissions"
                  value={data.totals.submissions}
                  icon={FileCheck2}
                  tone="primary"
                  progress={approvalShare}
                  hint={`${approvedCount} approved (${approvalShare}%)`}
                />
                <KpiCard
                  label="Weekly Reports"
                  value={data.totals.progressReports}
                  icon={NotebookPen}
                  tone="secondary"
                  progress={reviewedShare}
                  hint={`${reviewedCount} reviewed (${reviewedShare}%)`}
                />
              </KpiGrid>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <ChartCard
                  title="Submission Status"
                  description="Titles, proposals, and SRS documents across workflow states."
                  isEmpty={data.totals.submissions === 0}
                  emptyMessage="No workflow submissions recorded yet."
                >
                  <DonutChart
                    items={submissionItems}
                    totalLabel="Submissions"
                  />
                </ChartCard>

                <ChartCard
                  title="Weekly Progress Reports"
                  description="Advisor supervision report completion breakdown."
                  isEmpty={data.totals.progressReports === 0}
                  emptyMessage="No weekly progress reports recorded yet."
                >
                  <BarList items={progressItems} />
                </ChartCard>
              </div>
            </div>
          )
        ) : null}
      </ReportPanel>
    </div>
  );
}
