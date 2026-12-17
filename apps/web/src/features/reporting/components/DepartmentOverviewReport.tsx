"use client";

import { useState } from "react";
import { FileCheck2, FolderKanban, Users, UserRound } from "lucide-react";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportMetricCard } from "./ReportMetricCard";
import { ReportPanel } from "./ReportPanel";
import { ReportStatusBreakdown } from "./ReportStatusBreakdown";
import { useDepartmentOverview } from "../hooks/use-reporting";
import type { ReportingFilters } from "../types/reporting.types";

export function DepartmentOverviewReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const report = useDepartmentOverview(filters);
  const data = report.data;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Department Overview
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Project participation and workflow status across the department.
        </p>
      </div>
      <ReportFilterBar
        filters={filters}
        onChange={setFilters}
        actions={
          <ReportExportButtons report="department-overview" filters={filters} />
        }
      />
      <ReportPanel isLoading={report.isLoading} error={report.error}>
        {data ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ReportMetricCard
                label="Project groups"
                value={data.totals.groups}
                icon={FolderKanban}
              />
              <ReportMetricCard
                label="Students in groups"
                value={data.totals.students}
                icon={Users}
              />
              <ReportMetricCard
                label="Assigned advisors"
                value={data.totals.advisors}
                icon={UserRound}
              />
              <ReportMetricCard
                label="Submissions"
                value={data.totals.submissions}
                icon={FileCheck2}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ReportStatusBreakdown
                title="Submission status"
                counts={data.submissionsByStatus}
              />
              <ReportStatusBreakdown
                title="Weekly progress report status"
                counts={data.progressReportsByStatus}
              />
            </div>
          </div>
        ) : null}
      </ReportPanel>
    </div>
  );
}
