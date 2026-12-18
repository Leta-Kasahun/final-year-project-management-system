"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { ROUTES } from "@/constants";
import { useDebounce } from "@/hooks";
import {
  DashboardSkeleton,
  ErrorAlert,
  FilterMenu,
  TableToolbar,
} from "@/shared/components";
import {
  useAdvisorOverview,
  useSupervisionConfig,
  useWeeklyReports,
} from "../hooks";
import type { WeeklyReportStatus } from "../types";
import { AssignedGroupCard } from "./AssignedGroupCard";
import { GroupDetailDialog } from "./GroupDetailDialog";
import { ReportsTable } from "./ReportsTable";
import { SupervisionStats } from "./SupervisionStats";
import { WeeklyReportDetailDialog } from "./WeeklyReportDetailDialog";
import { WeeklyReportForm } from "./WeeklyReportForm";

const ALL = "ALL";

const STATUS_OPTIONS = [
  { value: ALL, label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "REVIEWED", label: "Reviewed" },
] as const;

const WEEK_OPTIONS = [
  { value: ALL, label: "All Weeks" },
  ...Array.from({ length: 52 }, (_, index) => ({
    value: String(index + 1),
    label: `Week ${index + 1}`,
  })),
];

export function AdvisorSupervisionWorkspace() {
  const overviewQuery = useAdvisorOverview();
  const configQuery = useSupervisionConfig();

  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [week, setWeek] = useState(ALL);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [formGroupId, setFormGroupId] = useState<string | undefined>();
  const [groupDetailId, setGroupDetailId] = useState<string | null>(null);
  const [reportDetailId, setReportDetailId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const groups = overviewQuery.data?.data?.groups ?? [];
  const overview = overviewQuery.data?.data;
  const ratingScale = configQuery.data?.data?.ratingScale;

  const reportsQuery = useWeeklyReports({
    ...(groupId !== ALL ? { groupId } : {}),
    ...(status !== ALL ? { status: status as WeeklyReportStatus } : {}),
    ...(week !== ALL ? { reportingWeek: Number(week) } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page,
    limit: 10,
  });

  const reportData = reportsQuery.data?.data;

  const openCreate = (preselectedGroupId?: string) => {
    setFormGroupId(preselectedGroupId);
    setFormOpen(true);
  };

  const openGroup = (id: string) => {
    setReportDetailId(null);
    setGroupDetailId(id);
  };

  const openReport = (id: string) => {
    setGroupDetailId(null);
    setReportDetailId(id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-[#0F172A]">
            Weekly Supervision
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Monitor your groups&apos; tasks, submit weekly reports, and evaluate
            each student.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={ROUTES.MY_GROUPS}
            className="inline-flex h-10 items-center gap-2 border border-[#E2E8F0] bg-white px-3 text-sm font-medium text-[#3A5578] hover:bg-[#EAF0F6]"
          >
            My Groups
            <ArrowRight className="size-4" />
          </Link>
          <button
            type="button"
            disabled={groups.length === 0}
            onClick={() => openCreate()}
            className="inline-flex h-10 items-center gap-2 bg-[#48B5E8] px-4 text-sm font-medium text-white hover:bg-[#279FD8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-4" />
            New Report
          </button>
        </div>
      </div>

      {overviewQuery.isLoading ? (
        <DashboardSkeleton />
      ) : overviewQuery.error ? (
        <ErrorAlert
          error={overviewQuery.error}
          title="Unable to load advisor supervision overview"
        />
      ) : overview ? (
        <>
          <SupervisionStats
            items={[
              {
                label: "Assigned Groups",
                value: overview.stats.assignedGroups,
              },
              {
                label: "Students",
                value: overview.stats.totalStudents,
                tone: "brand",
              },
              {
                label: "Draft Reports",
                value: overview.stats.draftReports,
              },
              {
                label: "Submitted",
                value: overview.stats.submittedReports,
                tone: "brand",
              },
              {
                label: "Overdue Tasks",
                value: overview.stats.overdueTasks,
                tone:
                  overview.stats.overdueTasks > 0
                    ? "error"
                    : "success",
              },
              {
                label: "Groups Needing Attention",
                value: overview.stats.groupsRequiringAttention,
                tone:
                  overview.stats.groupsRequiringAttention > 0
                    ? "accent"
                    : "success",
              },
            ]}
          />

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#0F172A]">
                Assigned Groups
              </h2>
              <span className="text-xs text-[#64748B]">
                {groups.length} group{groups.length === 1 ? "" : "s"}
              </span>
            </div>
            {groups.length === 0 ? (
              <div className="border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
                No project groups are currently assigned to you.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {groups.map((group) => (
                  <AssignedGroupCard
                    key={group.id}
                    group={group}
                    onView={() => openGroup(group.id)}
                    onCreateReport={() => openCreate(group.id)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#0F172A]">
              Weekly Report History
            </h2>
            <TableToolbar
              search={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              searchPlaceholder="Search by group or advisor..."
              filters={
                <div className="flex flex-wrap gap-2">
                  <FilterMenu
                    value={groupId}
                    onValueChange={(value) => {
                      setGroupId(value);
                      setPage(1);
                    }}
                    options={[
                      { value: ALL, label: "All Groups" },
                      ...groups.map((group) => ({
                        value: group.id,
                        label: group.name,
                      })),
                    ]}
                    label="Group"
                    ariaLabel="Filter by group"
                  />
                  <FilterMenu
                    value={status}
                    onValueChange={(value) => {
                      setStatus(value);
                      setPage(1);
                    }}
                    options={STATUS_OPTIONS}
                    label="Status"
                    ariaLabel="Filter by status"
                  />
                  <FilterMenu
                    value={week}
                    onValueChange={(value) => {
                      setWeek(value);
                      setPage(1);
                    }}
                    options={WEEK_OPTIONS}
                    label="Week"
                    ariaLabel="Filter by reporting week"
                  />
                </div>
              }
            />
            <ReportsTable
              reports={reportData?.items ?? []}
              isLoading={reportsQuery.isLoading}
              error={reportsQuery.error}
              page={reportData?.pagination.page ?? 1}
              totalPages={reportData?.pagination.totalPages ?? 1}
              onPageChange={setPage}
              onOpenReport={openReport}
            />
          </section>
        </>
      ) : null}

      <WeeklyReportForm
        key={`${formOpen}-${formGroupId ?? "new"}`}
        open={formOpen}
        onOpenChange={setFormOpen}
        groups={groups}
        defaultGroupId={formGroupId}
      />

      <GroupDetailDialog
        groupId={groupDetailId}
        onClose={() => setGroupDetailId(null)}
        isAdvisor
        ratingScale={ratingScale}
        onOpenReport={openReport}
        onCreateReport={openCreate}
      />

      <WeeklyReportDetailDialog
        key={reportDetailId ?? "no-report"}
        reportId={reportDetailId}
        onClose={() => setReportDetailId(null)}
        isAdvisor
        isDepartmentHead={false}
        ratingScale={ratingScale}
      />
    </div>
  );
}
