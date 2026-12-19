"use client";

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
import { USER_ROLES } from "@/constants";
import {
  ComingSoonCard,
  DashboardSkeleton,
  ErrorAlert,
  FilterMenu,
  SearchHighlight,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { useTitleMonitoringController } from "../hooks";
import { MonitoringDetailDrawer } from "./MonitoringDetailDrawer";
import { TablePagination } from "./TablePagination";
import { TitleStatusBadge } from "./TitleStatusBadge";

const MONITORING_FILTER_OPTIONS = [
  { label: "All Statuses", value: "ALL" },
  { label: "Not Started", value: "NOT_STARTED" },
  { label: "Draft", value: "DRAFT" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Under Review", value: "UNDER_REVIEW" },
  { label: "Title Approved", value: "APPROVED_TITLE_SELECTED" },
  { label: "All Rejected", value: "ALL_REJECTED" },
];

export function TitleMonitoringWorkspace() {
  const currentUser = useAuthStore((s) => s.user);
  const ctrl = useTitleMonitoringController();
  const rows = ctrl.monitoringQuery.data?.data ?? [];

  if (!currentUser) {
    return <DashboardSkeleton />;
  }

  if (currentUser.role !== USER_ROLES.DEPARTMENT_HEAD) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Department title monitoring is only available to the Department Head."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-h1">Title Monitoring</h1>
        <p className="text-body">
          Track project title rounds, inspect team members, and view submitted
          concept papers across all groups.
        </p>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search groups or titles..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              value={ctrl.cycleFilter}
              onValueChange={ctrl.setCycleFilter}
              options={ctrl.cycleFilterOptions}
              label="Cycle"
              ariaLabel="Filter by academic cycle"
              searchPlaceholder="Search cycles..."
            />
            <FilterMenu
              value={ctrl.statusFilter}
              onValueChange={ctrl.setStatusFilter}
              options={MONITORING_FILTER_OPTIONS}
              label="Status"
              ariaLabel="Filter by title status"
              searchPlaceholder="Filter status..."
            />
          </div>
        }
      />

      {ctrl.monitoringQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : ctrl.monitoringQuery.error ? (
        <ErrorAlert
          error={ctrl.monitoringQuery.error}
          title="Unable to load title monitoring"
        />
      ) : (
        <div className="border border-border-default bg-bg-surface">
          <Table>
            <TableHeader>
              <TableRow className="border-border-default bg-secondary hover:bg-secondary">
                <TableHead className="font-semibold text-text-primary">
                  Group
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Team &amp; Leader
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Advisor
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Round
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Approved Title
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Updated
                </TableHead>
                <TableHead className="text-right font-semibold text-text-primary">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    {ctrl.hasActiveFilters ? (
                      <div className="space-y-2">
                        <p>
                          No project groups match your current search or filter.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={ctrl.resetFilters}
                          className="rounded-none"
                        >
                          Clear filters
                        </Button>
                      </div>
                    ) : (
                      "No project groups found."
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.groupId}
                    className="border-border-default hover:bg-bg-hover"
                  >
                    <TableCell className="font-medium text-text-primary">
                      <div>
                        <SearchHighlight
                          text={row.groupName}
                          query={ctrl.debouncedSearch}
                        />
                      </div>
                      <span className="text-xs text-text-secondary">
                        {row.academicCycle.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-text-body">
                      <div className="font-medium text-text-primary">
                        {row.leaderName ?? "No leader"}
                      </div>
                      <span className="text-xs text-text-secondary">
                        {row.memberCount} members
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-text-body">
                      {row.advisorName ? (
                        row.advisorName
                      ) : (
                        <Badge
                          variant="outline"
                          className="rounded-none border-border-default bg-bg-main text-text-secondary"
                        >
                          Unassigned
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-text-body">
                      {row.latestRoundNumber > 0
                        ? `Round ${row.latestRoundNumber}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <TitleStatusBadge
                        kind="round"
                        status={row.latestStatus}
                      />
                    </TableCell>
                    <TableCell className="max-w-xs text-sm text-text-primary">
                      {row.approvedTitle ? (
                        <SearchHighlight
                          text={row.approvedTitle}
                          query={ctrl.debouncedSearch}
                        />
                      ) : (
                        <span className="text-text-secondary">Pending</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-text-secondary">
                      {formatDisplayDate(row.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant={
                          row.latestSubmittedRoundId ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => ctrl.openGroupDetail(row)}
                        className={
                          row.latestSubmittedRoundId
                            ? "h-8 cursor-pointer rounded-none bg-brand-primary px-3 text-white hover:bg-brand-hover"
                            : "h-8 cursor-pointer rounded-none border-border-default px-3 text-text-primary hover:bg-bg-hover"
                        }
                      >
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <TablePagination
            pagination={ctrl.monitoringQuery.data?.pagination}
            onPageChange={ctrl.setPage}
          />
        </div>
      )}

      <MonitoringDetailDrawer
        key={ctrl.selectedGroup?.groupId ?? "closed"}
        group={ctrl.selectedGroup}
        onClose={ctrl.closeGroupDetail}
      />
    </div>
  );
}
