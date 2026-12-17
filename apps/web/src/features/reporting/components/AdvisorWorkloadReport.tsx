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
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportPagination } from "./ReportPagination";
import { ReportPanel } from "./ReportPanel";
import { useAdvisorWorkload } from "../hooks/use-reporting";
import type { ReportingFilters } from "../types/reporting.types";

const PAGE_SIZE = 10;

export function AdvisorWorkloadReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const [page, setPage] = useState(1);
  const report = useAdvisorWorkload({
    ...(filters.academicCycleId
      ? { academicCycleId: filters.academicCycleId }
      : {}),
    page,
    limit: PAGE_SIZE,
  });
  const updateFilters = (next: ReportingFilters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Advisor Workload
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Assigned groups and student counts by advisor.
        </p>
      </div>
      <ReportFilterBar
        filters={filters}
        onChange={updateFilters}
        showDateRange={false}
        actions={
          <ReportExportButtons report="advisor-workload" filters={filters} />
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
                    Advisor
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Groups
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Active groups
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Students
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Group assignments
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.data.data.map((item) => (
                  <TableRow
                    key={item.advisor.id}
                    className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                  >
                    <TableCell className="font-medium text-[#0F172A]">
                      {item.advisor.firstName} {item.advisor.lastName}
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {item.groupCount}
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {item.activeGroupCount}
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {item.studentCount}
                    </TableCell>
                    <TableCell className="max-w-64 text-[#334155]">
                      {item.groups.map((group) => group.name).join(", ") ||
                        "No groups assigned"}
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
