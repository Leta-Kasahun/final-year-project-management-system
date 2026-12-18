"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
import { WeeklyReportDetailDialog } from "./WeeklyReportDetailDialog";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "SUBMITTED", label: "Awaiting Review (Submitted)" },
  { value: "REVIEWED", label: "Reviewed" },
  { value: "DRAFT", label: "Draft" },
] as const;

export function DepartmentSupervisionWorkspace() {
  const [search, setSearch] = useState("");
  const [cycleId, setCycleId] = useState("ALL");
  const [reportingWeek, setReportingWeek] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | WeeklyReportStatus>(
    "ALL",
  );
  const [advisorUserId, setAdvisorUserId] = useState("ALL");
  const [groupId, setGroupId] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const parsedWeek = reportingWeek === "ALL" ? undefined : Number(reportingWeek);
  const configQuery = useSupervisionConfig();
  const overviewQuery = useDepartmentOverview({
    cycleId: cycleId === "ALL" ? undefined : cycleId,
    reportingWeek: parsedWeek,
  });
  const reportsQuery = useWeeklyReports({
    search: search.trim() || undefined,
    cycleId: cycleId === "ALL" ? undefined : cycleId,
    reportingWeek: parsedWeek,
    status: statusFilter === "ALL" ? undefined : statusFilter,
    advisorUserId: advisorUserId === "ALL" ? undefined : advisorUserId,
    groupId: groupId === "ALL" ? undefined : groupId,
    page,
    limit: 12,
  });

  if (overviewQuery.isLoading) {
    return <DashboardSkeleton />;
  }

  if (overviewQuery.error) {
    return (
      <ErrorAlert
        error={overviewQuery.error}
        title="Unable to load supervision overview"
      />
    );
  }

  const overview = overviewQuery.data?.data;
  const stats = overview?.stats;
  const options = overview?.filterOptions;
  const reportList = reportsQuery.data?.data;
  const reports = reportList?.items ?? [];
  const pagination = reportList?.pagination;

  const cycleOptions = [
    { value: "ALL", label: "All cycles" },
    ...(options?.cycles ?? []),
  ];
  const weekOptions = [
    { value: "ALL", label: "All weeks" },
    ...(options?.weeks ?? []).map((week) => ({
      value: String(week),
      label: `Week ${week}`,
    })),
  ];
  const advisorOptions = [
    { value: "ALL", label: "All advisors" },
    ...(options?.advisors ?? []),
  ];
  const groupOptions = [
    { value: "ALL", label: "All groups" },
    ...(options?.groups ?? []),
  ];

  const hasActiveFilters =
    Boolean(search.trim()) ||
    cycleId !== "ALL" ||
    reportingWeek !== "ALL" ||
    statusFilter !== "ALL" ||
    advisorUserId !== "ALL" ||
    groupId !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setCycleId("ALL");
    setReportingWeek("ALL");
    setStatusFilter("ALL");
    setAdvisorUserId("ALL");
    setGroupId("ALL");
    setPage(1);
  };

  const summaryItems = [
    {
      label: "Awaiting Review",
      value: stats?.awaitingReview ?? 0,
      tone: (stats?.awaitingReview ?? 0) > 0 ? "text-[#279FD8]" : "text-text-primary",
    },
    {
      label: "Reviewed",
      value: stats?.reviewedReports ?? 0,
      tone: "text-[#059669]",
    },
    {
      label: "Missing Reports",
      value: stats?.missingReports ?? 0,
      tone: (stats?.missingReports ?? 0) > 0 ? "text-[#3A5578]" : "text-text-primary",
    },
    {
      label: "Concerning Groups",
      value: stats?.concerningGroups ?? 0,
      tone: (stats?.concerningGroups ?? 0) > 0 ? "text-danger" : "text-text-primary",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-h1 text-text-primary">Weekly Supervision</h1>
          <p className="mt-1 text-body text-text-secondary">
            Review submitted weekly reports across project groups and track
            missing or at-risk progress.
          </p>
        </div>

        {(stats?.awaitingReview ?? 0) > 0 && statusFilter !== "SUBMITTED" ? (
          <Button
            type="button"
            onClick={() => {
              setStatusFilter("SUBMITTED");
              setPage(1);
            }}
            className="h-10 rounded-none bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-hover"
          >
            Review Awaiting ({stats?.awaitingReview})
          </Button>
        ) : null}
      </div>

      {/* Compact Department Summary Strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-border-default border border-border-default bg-bg-surface sm:grid-cols-4 sm:divide-y-0">
        {summaryItems.map((item) => (
          <div key={item.label} className="px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
              {item.label}
            </p>
            <p className={`mt-1 text-xl font-semibold ${item.tone}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Unified Filter Toolbar + Reports Table */}
      <div className="space-y-4">
        <TableToolbar
          search={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Search group or advisor..."
          filters={
            <div className="flex flex-wrap gap-2">
              <FilterMenu
                label="Status"
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value as "ALL" | WeeklyReportStatus);
                  setPage(1);
                }}
                options={STATUS_OPTIONS}
              />
              <FilterMenu
                label="Cycle"
                value={cycleId}
                onValueChange={(value) => {
                  setCycleId(value);
                  setPage(1);
                }}
                options={cycleOptions}
                searchPlaceholder="Search cycles..."
              />
              <FilterMenu
                label="Week"
                value={reportingWeek}
                onValueChange={(value) => {
                  setReportingWeek(value);
                  setPage(1);
                }}
                options={weekOptions}
              />
              <FilterMenu
                label="Advisor"
                value={advisorUserId}
                onValueChange={(value) => {
                  setAdvisorUserId(value);
                  setPage(1);
                }}
                options={advisorOptions}
                searchPlaceholder="Search advisors..."
              />
              <FilterMenu
                label="Group"
                value={groupId}
                onValueChange={(value) => {
                  setGroupId(value);
                  setPage(1);
                }}
                options={groupOptions}
                searchPlaceholder="Search groups..."
              />
            </div>
          }
          actions={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-9 rounded-none text-xs text-text-secondary hover:text-text-primary"
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />

        <ReportsTable
          reports={reports}
          isLoading={reportsQuery.isLoading}
          error={reportsQuery.error}
          showAdvisor
          searchQuery={search}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
          page={pagination?.page ?? 1}
          totalPages={pagination?.totalPages ?? 1}
          onPageChange={setPage}
          onOpenReport={setSelectedReportId}
        />
      </div>

      <WeeklyReportDetailDialog
        reportId={selectedReportId}
        onClose={() => setSelectedReportId(null)}
        isAdvisor={false}
        isDepartmentHead
        ratingScale={configQuery.data?.data?.ratingScale}
      />
    </div>
  );
}
