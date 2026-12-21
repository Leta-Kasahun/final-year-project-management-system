"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Breadcrumbs,
  DataPagination,
  EmptyState,
  ErrorAlert,
  FilterSelect,
  PageHeader,
  TableSkeleton,
  SearchHighlight,
  SideDrawer,
  TableToolbar,
} from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import { formatDateTime } from "@/shared/utils/date.util";
import {
  APPEAL_COMPONENT_LABELS,
  APPEAL_STATUS_FILTER_OPTIONS,
} from "../constants/appeal.constants";
import {
  useAppealCommittees,
  useAppealDetail,
  useAppealReviewers,
  useDepartmentAppeals,
} from "../hooks/useAppeals";
import type { AppealStatus } from "../types/appeal.types";
import { AppealCorrectionBadge, AppealStatusBadge } from "./AppealStatusBadge";
import { DepartmentHeadAppealDetail } from "./DepartmentHeadAppealDetail";

export function DepartmentHeadAppealsWorkspace() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AppealStatus | "">("");
  const [selectedAppealId, setSelectedAppealId] = useState<string | null>(null);

  const listQuery = useDepartmentAppeals({
    page,
    limit: 20,
    search,
    status,
  });
  const committeesQuery = useAppealCommittees();
  const reviewersQuery = useAppealReviewers();
  const detailQuery = useAppealDetail(selectedAppealId);

  const items = listQuery.data?.items ?? [];

  return (
    <div className="min-w-0 space-y-5">
      <Breadcrumbs items={[{ label: "Result Appeals" }]} />
      <PageHeader
        title="Department Result Appeals"
        description="Screen submitted appeals, assign Examiner Committees, record component-level decisions, authorize Module 10 corrections, and manage closure."
      />

      <div className="space-y-4 border border-border-default bg-bg-surface p-4">
        <TableToolbar
          search={search}
          onSearchChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          searchPlaceholder="Search by reference, student, ID, or group..."
          filters={
            <FilterSelect
              ariaLabel="Filter by status"
              value={status}
              onValueChange={(val) => {
                setPage(1);
                setStatus(val as AppealStatus | "");
              }}
              options={[
                { value: "", label: "All statuses" },
                ...APPEAL_STATUS_FILTER_OPTIONS,
              ]}
              placeholder="All statuses"
            />
          }
        />

        {listQuery.isPending ? (
          <TableSkeleton />
        ) : listQuery.isError ? (
          <ErrorAlert
            title="Unable to load appeals"
            error={getFriendlyErrorMessage(listQuery.error)}
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="No appeals found"
            description="No department result appeals match your current filters."
          />
        ) : (
          <div className="overflow-x-auto border border-border-default">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-default bg-bg-main text-xs font-semibold uppercase text-text-secondary">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Components</th>
                  <th className="px-4 py-3">Committee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Correction</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-default">
                {items.map((appeal) => (
                  <tr key={appeal.id} className="hover:bg-bg-hover/60">
                    <td className="px-4 py-3 font-medium text-text-primary">
                      <SearchHighlight text={appeal.referenceCode ?? "—"} query={search} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-text-primary">
                        <SearchHighlight text={appeal.studentName} query={search} />
                      </p>
                      <p className="text-xs text-text-secondary">
                        {appeal.studentUniversityId ?? "—"} &middot; {appeal.groupName ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-body">
                      {appeal.challengedComponents
                        .map((c) => APPEAL_COMPONENT_LABELS[c])
                        .join(", ")}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {appeal.assignedCommitteeName ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-3">
                      <AppealStatusBadge status={appeal.status} />
                    </td>
                    <td className="px-4 py-3">
                      <AppealCorrectionBadge status={appeal.correctionStatus} />
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {formatDateTime(appeal.submittedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-none"
                        onClick={() => setSelectedAppealId(appeal.id)}
                      >
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {listQuery.data && listQuery.data.totalPages > 1 && (
          <DataPagination
            pagination={{
              page: listQuery.data.page,
              limit: listQuery.data.limit,
              total: listQuery.data.total,
              totalPages: listQuery.data.totalPages,
            }}
            label="appeals"
            onPageChange={setPage}
          />
        )}
      </div>

      <SideDrawer
        open={Boolean(selectedAppealId)}
        onClose={() => setSelectedAppealId(null)}
        title={detailQuery.data?.referenceCode ?? "Appeal Review"}
        subtitle="Department Head screening, decision, and Module 10 correction control"
      >
        {detailQuery.isPending ? (
          <TableSkeleton />
        ) : !detailQuery.data ? (
          <ErrorAlert title="Not found" error="Unable to load appeal." />
        ) : (
          <DepartmentHeadAppealDetail
            key={detailQuery.data.id}
            detail={detailQuery.data}
            committees={committeesQuery.data ?? []}
            reviewers={reviewersQuery.data ?? []}
          />
        )}
      </SideDrawer>
    </div>
  );
}
