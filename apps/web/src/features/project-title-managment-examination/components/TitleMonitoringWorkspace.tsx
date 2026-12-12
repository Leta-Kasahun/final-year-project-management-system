"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ErrorAlert,
  FilterMenu,
  SearchHighlight,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useTitleMonitoringController } from "../hooks";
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
  const ctrl = useTitleMonitoringController();
  const rows = ctrl.monitoringQuery.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="border border-border-default bg-bg-surface p-4">
        <h1 className="text-h2">Department Title Monitoring</h1>
        <p className="text-small">
          Track project title submission rounds and approvals across all groups.
        </p>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search groups or titles..."
        filters={
          <FilterMenu
            value={ctrl.statusFilter}
            onValueChange={ctrl.setStatusFilter}
            options={MONITORING_FILTER_OPTIONS}
            ariaLabel="Filter by title status"
          />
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
                <TableHead className="font-semibold text-text-primary">Group</TableHead>
                <TableHead className="font-semibold text-text-primary">Leader</TableHead>
                <TableHead className="font-semibold text-text-primary">Advisor</TableHead>
                <TableHead className="font-semibold text-text-primary">Round</TableHead>
                <TableHead className="font-semibold text-text-primary">Status</TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Approved Title
                </TableHead>
                <TableHead className="font-semibold text-text-primary">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    No matching project groups found.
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
                        {row.academicCycle.name} ({row.memberCount} members)
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-text-body">
                      {row.leaderName ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-text-body">
                      {row.advisorName ?? "Unassigned"}
                    </TableCell>
                    <TableCell className="text-sm text-text-body">
                      {row.latestRoundNumber > 0
                        ? `Round ${row.latestRoundNumber}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <TitleStatusBadge kind="round" status={row.latestStatus} />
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
    </div>
  );
}
