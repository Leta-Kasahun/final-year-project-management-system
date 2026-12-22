"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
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
  DrawerKeyValueList,
  DrawerSection,
  PageHeader,
  RowActionMenu,
  SideDrawer,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportPagination } from "./ReportPagination";
import { ReportPanel } from "./ReportPanel";
import { useStudentPerformance } from "../hooks/use-reporting";
import type {
  PaginatedReportingFilters,
  ReportingFilters,
  StudentPerformanceItem,
} from "../types/reporting.types";

export function StudentPerformanceReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedStudent, setSelectedStudent] =
    useState<StudentPerformanceItem | null>(null);

  const report = useStudentPerformance({
    ...filters,
    page,
    limit,
  } satisfies PaginatedReportingFilters);
  const updateFilters = (next: ReportingFilters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Student Performance"
        description="Submitted final-defense grades are normalized to percentages and averaged equally."
      />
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
                  <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
                    Action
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
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[12rem] truncate"
                        title={
                          item.groups.map((group) => group.name).join(", ") ||
                          undefined
                        }
                      >
                        {item.groups.map((group) => group.name).join(", ") || "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-[#334155]">
                      <div
                        className="max-w-[18rem] truncate"
                        title={
                          item.assessments.length > 0
                            ? item.assessments
                                .map(
                                  (assessment) =>
                                    `${assessment.type.replaceAll("_", " ")}: ${assessment.scorePercentage.toFixed(1)}%`,
                                )
                                .join(" · ")
                            : undefined
                        }
                      >
                        {item.assessments.length > 0
                          ? item.assessments
                              .map(
                                (assessment) =>
                                  `${assessment.type.replaceAll("_", " ")}: ${assessment.scorePercentage.toFixed(1)}%`,
                              )
                              .join(" · ")
                          : "No scores"}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium tabular-nums text-[#0F172A]">
                      {item.averageScorePercentage === null
                        ? "—"
                        : `${item.averageScorePercentage.toFixed(1)}%`}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActionMenu
                        ariaLabel={`Actions for ${item.student.firstName} ${item.student.lastName}`}
                        items={[
                          {
                            label: "View Details",
                            icon: <Eye className="size-4" />,
                            onClick: () => setSelectedStudent(item),
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ReportPagination
              pagination={report.data.pagination}
              label="students"
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </div>
        ) : null}
      </ReportPanel>

      <SideDrawer
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        size="md"
        title={
          selectedStudent
            ? `${selectedStudent.student.firstName} ${selectedStudent.student.lastName}`
            : "Student Performance"
        }
        subtitle={
          selectedStudent?.student.studentId ?? "University ID not assigned"
        }
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedStudent(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {selectedStudent ? (
          <div className="divide-y divide-[#E2E8F0]">
            <DrawerSection title="Overview">
              <DrawerKeyValueList
                items={[
                  {
                    label: "Student ID",
                    value:
                      selectedStudent.student.studentId ??
                      "University ID not assigned",
                    mono: true,
                  },
                  {
                    label: "Overall Average",
                    value: (
                      <span className="font-semibold tabular-nums text-[#0F172A]">
                        {selectedStudent.averageScorePercentage === null
                          ? "—"
                          : `${selectedStudent.averageScorePercentage.toFixed(1)}%`}
                      </span>
                    ),
                  },
                  {
                    label: "Project Groups",
                    value:
                      selectedStudent.groups
                        .map((g) => `${g.name} (${g.academicCycle.name})`)
                        .join(", ") || "—",
                  },
                ]}
              />
            </DrawerSection>

            <DrawerSection
              title={`Assessment Breakdown (${selectedStudent.assessments.length})`}
            >
              {selectedStudent.assessments.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No defense assessments recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto border border-[#E2E8F0]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E8F0] bg-[#EAF0F6] text-[#0F172A]">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Assessment</th>
                        <th className="px-3 py-2 font-semibold">Group</th>
                        <th className="px-3 py-2 font-semibold">Raw Score</th>
                        <th className="px-3 py-2 text-right font-semibold">
                          Normalized %
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {selectedStudent.assessments.map((assessment) => (
                        <tr key={assessment.id}>
                          <td className="px-3 py-2 font-medium text-[#0F172A]">
                            <div>{assessment.type.replaceAll("_", " ")}</div>
                            <div className="text-[11px] font-normal text-[#64748B]">
                              {formatDisplayDate(assessment.assessedAt)}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-[#334155]">
                            {assessment.group.name}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-[#334155]">
                            {assessment.score} / {assessment.maximumScore}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#0F172A]">
                            {assessment.scorePercentage.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </DrawerSection>
          </div>
        ) : null}
      </SideDrawer>
    </div>
  );
}
