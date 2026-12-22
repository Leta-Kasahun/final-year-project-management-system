"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  PageHeader,
  RowActionMenu,
  SideDrawer,
} from "@/shared/components";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportPagination } from "./ReportPagination";
import { ReportPanel } from "./ReportPanel";
import { useAdvisorWorkload } from "../hooks/use-reporting";
import type {
  AdvisorWorkloadItem,
  ReportingFilters,
} from "../types/reporting.types";

export function AdvisorWorkloadReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedAdvisor, setSelectedAdvisor] =
    useState<AdvisorWorkloadItem | null>(null);

  const report = useAdvisorWorkload({
    ...(filters.academicCycleId
      ? { academicCycleId: filters.academicCycleId }
      : {}),
    page,
    limit,
  });
  const updateFilters = (next: ReportingFilters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Advisor Workload"
        description="Assigned groups and student counts by advisor."
      />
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
                  <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
                    Action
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
                      <div
                        className="max-w-[12rem] truncate"
                        title={`${item.advisor.firstName} ${item.advisor.lastName}`}
                      >
                        {item.advisor.firstName} {item.advisor.lastName}
                      </div>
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
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[14rem] truncate"
                        title={
                          item.groups.map((group) => group.name).join(", ") ||
                          undefined
                        }
                      >
                        {item.groups.map((group) => group.name).join(", ") ||
                          "No groups assigned"}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActionMenu
                        ariaLabel={`Actions for ${item.advisor.firstName} ${item.advisor.lastName}`}
                        items={[
                          {
                            label: "View Details",
                            icon: <Eye className="size-4" />,
                            onClick: () => setSelectedAdvisor(item),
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
              label="advisors"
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
        open={Boolean(selectedAdvisor)}
        onClose={() => setSelectedAdvisor(null)}
        size="md"
        title={
          selectedAdvisor
            ? `${selectedAdvisor.advisor.firstName} ${selectedAdvisor.advisor.lastName}`
            : "Advisor Workload"
        }
        subtitle="Assigned project groups and supervised students"
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedAdvisor(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {selectedAdvisor ? (
          <div className="divide-y divide-[#E2E8F0]">
            <dl className="grid grid-cols-3 gap-4 pb-5">
              <div>
                <dt className="text-xs font-medium text-[#64748B]">
                  Total Groups
                </dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-[#0F172A]">
                  {selectedAdvisor.groupCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#64748B]">
                  Active Groups
                </dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-[#0F172A]">
                  {selectedAdvisor.activeGroupCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#64748B]">Students</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-[#0F172A]">
                  {selectedAdvisor.studentCount}
                </dd>
              </div>
            </dl>

            <section className="space-y-3 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Assigned Project Groups ({selectedAdvisor.groups.length})
              </h3>
              {selectedAdvisor.groups.length === 0 ? (
                <p className="text-sm text-[#64748B]">No groups assigned.</p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0]">
                  {selectedAdvisor.groups.map((group) => (
                    <div
                      key={group.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#0F172A]">
                          {group.name}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {group.studentCount} student(s)
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          group.status === "ACTIVE"
                            ? "rounded-none border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
                            : "rounded-none border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                        }
                      >
                        {group.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </SideDrawer>
    </div>
  );
}
