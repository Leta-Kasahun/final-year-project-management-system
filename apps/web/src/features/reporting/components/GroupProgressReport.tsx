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
import { formatDisplayDate } from "@/shared/utils";
import { ReportFilterBar } from "./ReportFilterBar";
import { ReportExportButtons } from "./ReportExportButtons";
import { ReportPagination } from "./ReportPagination";
import { ReportPanel } from "./ReportPanel";
import { useGroupProgress } from "../hooks/use-reporting";
import type {
  GroupProgressItem,
  ReportingFilters,
} from "../types/reporting.types";

export function GroupProgressReport() {
  const [filters, setFilters] = useState<ReportingFilters>({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedGroup, setSelectedGroup] =
    useState<GroupProgressItem | null>(null);

  const report = useGroupProgress({ ...filters, page, limit });
  const updateFilters = (next: ReportingFilters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Group Progress"
        description="Latest weekly progress report for each project group."
      />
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
                    Project Title
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Advisor
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Students
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Latest report
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Progress assessment
                  </TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">
                    Report status
                  </TableHead>
                  <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.data.data.map((group) => (
                  <TableRow
                    key={group.id}
                    className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                  >
                    <TableCell className="font-medium text-[#0F172A]">
                      <div className="max-w-[11rem] truncate" title={group.name}>
                        {group.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[14rem] truncate"
                        title={group.projectTitle ?? undefined}
                      >
                        {group.projectTitle ?? "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[11rem] truncate"
                        title={
                          group.advisor
                            ? `${group.advisor.firstName} ${group.advisor.lastName}`
                            : "Unassigned"
                        }
                      >
                        {group.advisor
                          ? `${group.advisor.firstName} ${group.advisor.lastName}`
                          : "Unassigned"}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {group.memberCount}
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      {group.latestReport
                        ? `Week ${group.latestReport.reportingWeek}`
                        : "No report"}
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {group.latestReport
                        ? group.latestReport.overallProgress.replaceAll("_", " ")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      {group.latestReport
                        ? group.latestReport.status.replaceAll("_", " ")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActionMenu
                        ariaLabel={`Actions for ${group.name}`}
                        items={[
                          {
                            label: "View Details",
                            icon: <Eye className="size-4" />,
                            onClick: () => setSelectedGroup(group),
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
              label="groups"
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
        open={Boolean(selectedGroup)}
        onClose={() => setSelectedGroup(null)}
        size="md"
        title={selectedGroup?.name ?? "Group Progress"}
        subtitle={
          selectedGroup?.projectTitle ?? "Project title not set"
        }
        badge={
          selectedGroup ? (
            <Badge
              variant="outline"
              className={
                selectedGroup.status === "ACTIVE"
                  ? "rounded-none border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
                  : "rounded-none border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
              }
            >
              {selectedGroup.status}
            </Badge>
          ) : null
        }
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedGroup(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {selectedGroup ? (
          <div className="divide-y divide-[#E2E8F0]">
            <dl className="grid grid-cols-1 gap-4 pb-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-[#64748B]">Advisor</dt>
                <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                  {selectedGroup.advisor
                    ? `${selectedGroup.advisor.firstName} ${selectedGroup.advisor.lastName}`
                    : "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#64748B]">
                  Active Members
                </dt>
                <dd className="mt-0.5 text-sm font-medium tabular-nums text-[#0F172A]">
                  {selectedGroup.memberCount}
                </dd>
              </div>
            </dl>

            <section className="space-y-3 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Latest Weekly Report
              </h3>
              {!selectedGroup.latestReport ? (
                <p className="text-sm text-[#64748B]">
                  No weekly report has been submitted for this group yet.
                </p>
              ) : (
                <div className="space-y-3">
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-medium text-[#64748B]">
                        Reporting Week
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                        Week {selectedGroup.latestReport.reportingWeek}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#64748B]">
                        Progress
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                        {selectedGroup.latestReport.overallProgress.replaceAll(
                          "_",
                          " ",
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#64748B]">
                        Status
                      </dt>
                      <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                        {selectedGroup.latestReport.status.replaceAll("_", " ")}
                      </dd>
                    </div>
                  </dl>
                  {selectedGroup.latestReport.submittedAt ? (
                    <p className="text-xs text-[#64748B]">
                      Submitted{" "}
                      {formatDisplayDate(selectedGroup.latestReport.submittedAt)}
                    </p>
                  ) : null}
                  {selectedGroup.latestReport.summary ? (
                    <p className="text-sm leading-relaxed text-[#334155]">
                      {selectedGroup.latestReport.summary}
                    </p>
                  ) : null}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </SideDrawer>
    </div>
  );
}
