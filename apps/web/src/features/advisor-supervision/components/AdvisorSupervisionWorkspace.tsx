"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, FolderKanban, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants";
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
import { WeeklyReportDetailDialog } from "./WeeklyReportDetailDialog";
import { WeeklyReportForm } from "./WeeklyReportForm";

type AdvisorTab = "reports" | "groups";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "REVIEWED", label: "Reviewed" },
] as const;

export function AdvisorSupervisionWorkspace() {
  const [activeTab, setActiveTab] = useState<AdvisorTab>("reports");
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | WeeklyReportStatus>(
    "ALL",
  );
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [createGroupId, setCreateGroupId] = useState<string | undefined>();
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<{
    id: string;
    initialTab: "overview" | "evaluations";
  } | null>(null);

  const configQuery = useSupervisionConfig();
  const overviewQuery = useAdvisorOverview();
  const reportsQuery = useWeeklyReports({
    search: search.trim() || undefined,
    groupId: groupFilter === "ALL" ? undefined : groupFilter,
    status: statusFilter === "ALL" ? undefined : statusFilter,
    page,
    limit: 10,
  });

  if (overviewQuery.isLoading) {
    return <DashboardSkeleton />;
  }

  if (overviewQuery.error) {
    return (
      <ErrorAlert
        error={overviewQuery.error}
        title="Unable to load advisor supervision"
      />
    );
  }

  const overview = overviewQuery.data?.data;
  const groups = overview?.groups ?? [];
  const stats = overview?.stats;
  const ratingScale = configQuery.data?.data?.ratingScale;
  const reportList = reportsQuery.data?.data;
  const reports = reportList?.items ?? [];
  const pagination = reportList?.pagination;

  const groupOptions = [
    { value: "ALL", label: "All groups" },
    ...groups.map((group) => ({ value: group.id, label: group.name })),
  ];

  const activeGroupForReport = selectedReport
    ? groups.find((group) =>
        reports.some(
          (item) => item.id === selectedReport.id && item.groupId === group.id,
        ),
      )
    : undefined;

  const hasActiveFilters =
    Boolean(search.trim()) ||
    groupFilter !== "ALL" ||
    statusFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setGroupFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const openCreate = (groupId?: string) => {
    setCreateGroupId(groupId);
    setCreateOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-h1 text-text-primary">Weekly Supervision</h1>
          <p className="mt-1 text-body text-text-secondary">
            Create weekly group reports, complete individual student evaluations,
            and submit to the department head.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={ROUTES.MY_GROUPS}
            className="inline-flex h-10 items-center gap-2 border border-border-default bg-bg-surface px-3.5 text-sm font-medium text-text-primary transition-colors hover:bg-bg-hover"
          >
            My Groups
            <ArrowRight className="size-4" />
          </Link>
          <Button
            type="button"
            disabled={groups.length === 0}
            onClick={() => openCreate()}
            className="h-10 rounded-none bg-brand-primary px-4 text-sm font-medium text-white hover:bg-brand-hover"
          >
            <Plus className="size-4" />
            New Weekly Report
          </Button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default">
        <div className="flex">
          <button
            type="button"
            onClick={() => setActiveTab("reports")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "reports"
                ? "border-brand-primary text-text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <ClipboardList className="size-4" />
            Weekly Reports
            {pagination ? (
              <span className="border border-border-default bg-bg-main px-1.5 py-0.5 text-xs text-text-secondary">
                {pagination.total}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("groups")}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "groups"
                ? "border-brand-primary text-text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <FolderKanban className="size-4" />
            Assigned Groups
            <span className="border border-border-default bg-bg-main px-1.5 py-0.5 text-xs text-text-secondary">
              {groups.length}
            </span>
          </button>
        </div>

        {(stats?.draftReports ?? 0) > 0 && statusFilter !== "DRAFT" ? (
          <button
            type="button"
            onClick={() => {
              setActiveTab("reports");
              setStatusFilter("DRAFT");
              setPage(1);
            }}
            className="mb-1.5 border border-brand-primary bg-[#EAF7FE] px-3 py-1 text-xs font-medium text-[#279FD8] hover:bg-[#D9F0FC]"
          >
            View {stats?.draftReports} draft
            {stats?.draftReports === 1 ? "" : "s"} pending submission
          </button>
        ) : null}
      </div>

      {activeTab === "reports" ? (
        <div className="space-y-4">
          <TableToolbar
            search={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            searchPlaceholder="Search by group name..."
            filters={
              <div className="flex flex-wrap gap-2">
                <FilterMenu
                  label="Group"
                  value={groupFilter}
                  onValueChange={(value) => {
                    setGroupFilter(value);
                    setPage(1);
                  }}
                  options={groupOptions}
                  searchPlaceholder="Search groups..."
                />
                <FilterMenu
                  label="Status"
                  value={statusFilter}
                  onValueChange={(value) => {
                    setStatusFilter(value as "ALL" | WeeklyReportStatus);
                    setPage(1);
                  }}
                  options={STATUS_OPTIONS}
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
            searchQuery={search}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
            page={pagination?.page ?? 1}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={setPage}
            onOpenReport={(reportId) =>
              setSelectedReport({ id: reportId, initialTab: "overview" })
            }
          />
        </div>
      ) : groups.length === 0 ? (
        <div className="border border-border-default bg-bg-surface p-8 text-center text-sm text-text-secondary">
          No project groups are currently assigned to you.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <AssignedGroupCard
              key={group.id}
              group={group}
              onView={() => setSelectedGroupId(group.id)}
              onCreateReport={() => openCreate(group.id)}
            />
          ))}
        </div>
      )}

      <WeeklyReportForm
        key={`${createOpen}-${createGroupId ?? "default"}`}
        open={createOpen}
        onOpenChange={setCreateOpen}
        groups={groups}
        defaultGroupId={createGroupId}
        onCreated={(reportId) =>
          setSelectedReport({ id: reportId, initialTab: "evaluations" })
        }
      />

      <GroupDetailDialog
        groupId={selectedGroupId}
        onClose={() => setSelectedGroupId(null)}
        isAdvisor
        ratingScale={ratingScale}
        onOpenReport={(reportId) => {
          setSelectedGroupId(null);
          setSelectedReport({ id: reportId, initialTab: "overview" });
        }}
        onCreateReport={(groupId) => {
          setSelectedGroupId(null);
          openCreate(groupId);
        }}
      />

      <WeeklyReportDetailDialog
        reportId={selectedReport?.id ?? null}
        initialTab={selectedReport?.initialTab ?? "overview"}
        onClose={() => setSelectedReport(null)}
        isAdvisor
        isDepartmentHead={false}
        members={activeGroupForReport?.members}
        ratingScale={ratingScale}
      />
    </div>
  );
}
