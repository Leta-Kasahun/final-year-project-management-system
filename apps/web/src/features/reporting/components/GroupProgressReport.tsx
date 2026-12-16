"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDisplayDate } from "@/shared/utils";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportPagination } from "./ReportPagination";
import { ReportPanel } from "./ReportPanel";
import { useGroupProgress } from "../hooks/use-reporting";
import type {
  PaginatedReportingFilters,
  ReportingFilters,
} from "../types/reporting.types";

const PAGE_SIZE = 10;

export function GroupProgressReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const [page, setPage] = useState(1);
  const query: PaginatedReportingFilters = {
    ...filters,
    page,
    limit: PAGE_SIZE,
  };
  const report = useGroupProgress(query);
  const updateFilters = (next: ReportingFilters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Group Progress
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Latest weekly progress report for each project group.
        </p>
      </div>
      <ReportFilterBar
        filters={filters}
        onChange={updateFilters}
        actions={
          <ReportExportButtons report="group-progress" filters={filters} />
        }
      />
      <ReportPanel
        isLoading={report.isLoading}
        error={report.error}
        isEmpty={report.data?.data.length === 0}
      >
        {report.data ? (
          <div className="border border-[#E2E8F0] bg-white">
            <Table>
              <TableHeader>
                <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                  <TableHead className="font-semibold text-[#0F172A]">
                    Group
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Advisor
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Students
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Latest week
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Progress
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Report status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.data.data.map((group) => (
                  <TableRow
                    key={group.id}
                    className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                  >
                    <TableCell>
                      <p className="font-medium text-[#0F172A]">{group.name}</p>
                      <p className="max-w-56 truncate text-xs text-[#64748B]">
                        {group.projectTitle ?? "Project title not set"}
                      </p>
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      {group.advisor
                        ? `${group.advisor.firstName} ${group.advisor.lastName}`
                        : "Unassigned"}
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {group.memberCount}
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      {group.latestReport
                        ? formatDisplayDate(group.latestReport.weekStartingAt)
                        : "No report"}
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {group.latestReport
                        ? `${group.latestReport.progressPercentage}%`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      {group.latestReport
                        ? group.latestReport.status.replaceAll("_", " ")
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ReportPagination
              pagination={report.data.pagination}
              onPageChange={setPage}
            />
          </div>
        ) : null}
      </ReportPanel>
    </div>
  );
}
