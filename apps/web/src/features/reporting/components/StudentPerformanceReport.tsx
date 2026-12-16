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
import { useStudentPerformance } from "../hooks/use-reporting";
import type {
  PaginatedReportingFilters,
  ReportingFilters,
} from "../types/reporting.types";

const PAGE_SIZE = 10;

export function StudentPerformanceReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const [page, setPage] = useState(1);
  const report = useStudentPerformance({
    ...filters,
    page,
    limit: PAGE_SIZE,
  } satisfies PaginatedReportingFilters);
  const updateFilters = (next: ReportingFilters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Student Performance
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Submitted final-defense grades are normalized to percentages and
          averaged equally.
        </p>
      </div>
      <ReportFilterBar
        filters={filters}
        onChange={updateFilters}
        actions={
          <ReportExportButtons report="student-performance" filters={filters} />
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
                    Student
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Student ID
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Groups
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Assessments
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Average
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.data.data.map((item) => (
                  <TableRow
                    key={item.student.id}
                    className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                  >
                    <TableCell className="font-medium text-[#0F172A]">
                      {item.student.firstName} {item.student.lastName}
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      {item.student.studentId ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-48 text-[#334155]">
                      {item.groups.map((group) => group.name).join(", ") || "—"}
                    </TableCell>
                    <TableCell className="min-w-48 text-xs text-[#334155]">
                      {item.assessments.length > 0
                        ? item.assessments
                            .map(
                              (assessment) =>
                                `${assessment.type.replaceAll("_", " ")}: ${assessment.scorePercentage.toFixed(1)}%`,
                            )
                            .join(" · ")
                        : "No scores"}
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums text-[#0F172A]">
                      {item.averageScorePercentage === null
                        ? "—"
                        : `${item.averageScorePercentage.toFixed(1)}%`}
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
