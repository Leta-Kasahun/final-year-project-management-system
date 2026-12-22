"use client";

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
import { USER_ROLES } from "@/constants";
import {
  AccessRestrictedState,
  DashboardSkeleton,
  DataPagination,
  ErrorAlert,
  FilterMenu,
  PageHeader,
  RowActionMenu,
  SearchHighlight,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { useTitleMonitoringController } from "../hooks";
import { MonitoringDetailDrawer } from "./MonitoringDetailDrawer";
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
      <AccessRestrictedState description="Department title monitoring is only available to the Department Head." />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Title Monitoring"
        description="Track project title rounds, inspect team members, and view submitted concept papers across all groups."
      />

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
        <div className="border border-[#E2E8F0] bg-white">
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                <TableHead className="font-semibold text-[#0F172A]">
                  Group
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Cycle
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Leader
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Members
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Advisor
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Round
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Approved Title
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Updated
                </TableHead>
                <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="py-10 text-center text-sm text-[#64748B]"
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
                    className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                  >
                    <TableCell className="font-medium text-[#0F172A]">
                      <div
                        className="max-w-[10rem] truncate"
                        title={row.groupName}
                      >
                        <SearchHighlight
                          text={row.groupName}
                          query={ctrl.debouncedSearch}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[10rem] truncate"
                        title={row.academicCycle.name}
                      >
                        {row.academicCycle.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[10rem] truncate"
                        title={row.leaderName ?? "No leader"}
                      >
                        {row.leaderName ?? "No leader"}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums text-[#334155]">
                      {row.memberCount}
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      {row.advisorName ? (
                        <div
                          className="max-w-[10rem] truncate"
                          title={row.advisorName}
                        >
                          {row.advisorName}
                        </div>
                      ) : (
                        <Badge
                          variant="outline"
                          className="rounded-none border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]"
                        >
                          Unassigned
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-[#334155]">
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
                    <TableCell className="text-[#334155]">
                      {row.approvedTitle ? (
                        <div
                          className="max-w-[13rem] truncate"
                          title={row.approvedTitle}
                        >
                          <SearchHighlight
                            text={row.approvedTitle}
                            query={ctrl.debouncedSearch}
                          />
                        </div>
                      ) : (
                        <span className="text-[#64748B]">Pending</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-[#64748B]">
                      {formatDisplayDate(row.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActionMenu
                        ariaLabel={`Actions for ${row.groupName}`}
                        items={[
                          {
                            label: "View Details",
                            icon: <Eye className="size-4" />,
                            onClick: () => ctrl.openGroupDetail(row),
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {ctrl.monitoringQuery.data?.pagination ? (
            <DataPagination
              pagination={ctrl.monitoringQuery.data.pagination}
              label="groups"
              onPageChange={ctrl.setPage}
              onLimitChange={ctrl.setLimit}
            />
          ) : null}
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
