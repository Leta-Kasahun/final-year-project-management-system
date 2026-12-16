"use client";

import { useState } from "react";
import { useDebounce } from "@/hooks";
import {
  DashboardSkeleton,
  ErrorAlert,
  FilterMenu,
  TableToolbar,
} from "@/shared/components";
import {
  useDepartmentOverview,
  useSupervisionConfig,
  useWeeklyReports,
} from "../hooks";
import type { WeeklyReportStatus } from "../types";
import { ReportsTable } from "./ReportsTable";
import { SupervisionStats } from "./SupervisionStats";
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
  const [overviewWeek, setOverviewWeek] = useState(ALL);
  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState(ALL);
  const [advisorUserId, setAdvisorUserId] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [reportWeek, setReportWeek] = useState(ALL);
  const [page, setPage] = useState(1);
  const [reportDetailId, setReportDetailId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const overviewParams = {
    ...(cycleId !== ALL ? { cycleId } : {}),
    ...(overviewWeek !== ALL ? { reportingWeek: Number(overviewWeek) } : {}),
  };
  const overviewQuery = useDepartmentOverview(overviewParams);
  const configQuery = useSupervisionConfig();
  const overview = overviewQuery.data?.data;
  const filterOptions = overview?.filterOptions;

  const reportsQuery = useWeeklyReports({
    ...(cycleId !== ALL ? { cycleId } : {}),
    ...(reportWeek !== ALL ? { reportingWeek: Number(reportWeek) } : {}),
    ...(groupId !== ALL ? { groupId } : {}),
    ...(advisorUserId !== ALL ? { advisorUserId } : {}),
    ...(status !== ALL ? { status: status as WeeklyReportStatus } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page,
    limit: 10,
  });
  const reportData = reportsQuery.data?.data;

  const resetPage = () => setPage(1);

  return (
    <div className="space-y-6">
      <div className="border border-[#E2E8F0] bg-white p-4">
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Supervision & Weekly Evaluation
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Monitor advisor reporting across all project groups, review submitted
          reports, and follow up on missing or concerning weeks.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border border-[#E2E8F0] bg-white p-3">
        <FilterMenu
          value={cycleId}
          onValueChange={(value) => {
            setCycleId(value);
            setOverviewWeek(ALL);
            setReportWeek(ALL);
            resetPage();
          }}
          options={[
            { value: ALL, label: "All Cycles" },
            ...(filterOptions?.cycles ?? []),
          ]}
          label="Cycle"
          ariaLabel="Filter by academic cycle"
        />
        <FilterMenu
          value={overviewWeek}
          onValueChange={(value) => {
            setOverviewWeek(value);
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
          ariaLabel="Filter overview by week"
        />
        <span className="text-xs text-[#64748B]">
          {overview?.stats.reportingWeek
            ? `Overview week: ${overview.stats.reportingWeek}`
            : "Showing latest available week"}
        </span>
      </div>

      {overviewQuery.isLoading ? (
        <DashboardSkeleton />
      ) : overviewQuery.error ? (
        <ErrorAlert
          error={overviewQuery.error}
          title="Unable to load department supervision overview"
        />
      ) : overview ? (
        <>
          <SupervisionStats
            items={[
              { label: "Reports", value: overview.stats.totalReports },
              {
                label: "Awaiting Review",
                value: overview.stats.awaitingReview,
                tone: overview.stats.awaitingReview > 0 ? "brand" : "success",
              },
              {
                label: "Reviewed",
                value: overview.stats.reviewedReports,
                tone: "success",
              },
              { label: "Draft Reports", value: overview.stats.draftReports },
              {
                label: "Missing Reports",
                value: overview.stats.missingReports,
                tone: overview.stats.missingReports > 0 ? "accent" : "success",
              },
              {
                label: "Concerning Groups",
                value: overview.stats.concerningGroups,
                tone:
                  overview.stats.concerningGroups > 0 ? "error" : "success",
              },
            ]}
          />

          {overview.recentSubmissions.length > 0 ? (
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-[#0F172A]">
                Recent Submissions
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {overview.recentSubmissions.map((report) => (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => setReportDetailId(report.id)}
                    className="border border-[#E2E8F0] bg-white p-3 text-left hover:bg-[#F0F9FF]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {report.groupName}
                      </p>
                      <span className="text-xs text-[#64748B]">
                        Week {report.reportingWeek}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {report.advisorName} • {report.status.toLowerCase()}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#0F172A]">
              Report History
            </h2>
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
              totalPages={reportData?.pagination.totalPages ?? 1}
              onPageChange={setPage}
              onOpenReport={setReportDetailId}
            />
          </section>
        </>
      ) : null}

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
