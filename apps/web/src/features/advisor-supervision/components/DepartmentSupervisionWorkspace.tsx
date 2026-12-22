"use client";

import { useState } from "react";
import { useDebounce } from "@/hooks";
import {
  FilterMenu,
  PageHeader,
  TableToolbar,
} from "@/shared/components";
import {
  useDepartmentOverview,
  useSupervisionConfig,
  useWeeklyReports,
} from "../hooks";
import type { WeeklyReportStatus } from "../types";
import { ReportsTable } from "./ReportsTable";
import { WeeklyReportDetailDialog } from "./WeeklyReportDetailDialog";

const ALL = "ALL";

const STATUS_OPTIONS = [
  { value: ALL, label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Awaiting Review" },
  { value: "REVIEWED", label: "Reviewed" },
] as const;

export function DepartmentSupervisionWorkspace() {
  const [cycleId, setCycleId] = useState(ALL);
  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState(ALL);
  const [advisorUserId, setAdvisorUserId] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [reportWeek, setReportWeek] = useState(ALL);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [reportDetailId, setReportDetailId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const overviewQuery = useDepartmentOverview(
    cycleId !== ALL ? { cycleId } : {},
  );
  const configQuery = useSupervisionConfig();
  const filterOptions = overviewQuery.data?.data?.filterOptions;

  const reportsQuery = useWeeklyReports({
    ...(cycleId !== ALL ? { cycleId } : {}),
    ...(reportWeek !== ALL ? { reportingWeek: Number(reportWeek) } : {}),
    ...(groupId !== ALL ? { groupId } : {}),
    ...(advisorUserId !== ALL ? { advisorUserId } : {}),
    ...(status !== ALL ? { status: status as WeeklyReportStatus } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page,
    limit,
  });
  const reportData = reportsQuery.data?.data;

  const resetPage = () => setPage(1);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Supervision & Weekly Evaluation"
        description="Monitor advisor reporting across all project groups, review submitted reports, and follow up on missing or concerning weeks."
      />

      <section className="space-y-3">
        <TableToolbar
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            resetPage();
          }}
          searchPlaceholder="Search by group or advisor..."
          filters={
            <div className="flex flex-wrap gap-2">
              <FilterMenu
                value={cycleId}
                onValueChange={(value) => {
                  setCycleId(value);
                  setReportWeek(ALL);
                  resetPage();
                }}
                options={[
                  { value: ALL, label: "All Cycles" },
                  ...(filterOptions?.cycles ?? []),
                ]}
                label="Cycle"
                ariaLabel="Filter reports by cycle"
              />
              <FilterMenu
                value={reportWeek}
                onValueChange={(value) => {
                  setReportWeek(value);
                  resetPage();
                }}
                options={[
                  { value: ALL, label: "All Weeks" },
                  ...(filterOptions?.weeks ?? []).map((value) => ({
                    value: String(value),
                    label: `Week ${value}`,
                  })),
                ]}
                label="Week"
                ariaLabel="Filter reports by week"
              />
              <FilterMenu
                value={advisorUserId}
                onValueChange={(value) => {
                  setAdvisorUserId(value);
                  resetPage();
                }}
                options={[
                  { value: ALL, label: "All Advisors" },
                  ...(filterOptions?.advisors ?? []),
                ]}
                label="Advisor"
                ariaLabel="Filter by advisor"
              />
              <FilterMenu
                value={groupId}
                onValueChange={(value) => {
                  setGroupId(value);
                  resetPage();
                }}
                options={[
                  { value: ALL, label: "All Groups" },
                  ...(filterOptions?.groups ?? []),
                ]}
                label="Group"
                ariaLabel="Filter by group"
              />
              <FilterMenu
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  resetPage();
                }}
                options={STATUS_OPTIONS}
                label="Status"
                ariaLabel="Filter by status"
              />
            </div>
          }
        />
        <ReportsTable
          reports={reportData?.items ?? []}
          isLoading={reportsQuery.isLoading}
          error={reportsQuery.error}
          showAdvisor
          page={reportData?.pagination.page ?? 1}
          limit={limit}
          totalPages={reportData?.pagination.totalPages ?? 1}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
          onOpenReport={setReportDetailId}
        />
      </section>

      <WeeklyReportDetailDialog
        key={reportDetailId ?? "no-report"}
        reportId={reportDetailId}
        onClose={() => setReportDetailId(null)}
        isAdvisor={false}
        isDepartmentHead
        ratingScale={configQuery.data?.data?.ratingScale}
      />
    </div>
  );
}
