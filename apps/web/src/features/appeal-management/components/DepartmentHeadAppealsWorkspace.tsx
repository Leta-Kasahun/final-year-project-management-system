"use client";

import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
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
  DataPagination,
  DrawerSkeleton,
  EmptyState,
  ErrorAlert,
  FilterMenu,
  PageHeader,
  RowActionMenu,
  SearchHighlight,
  SideDrawer,
  TableSkeleton,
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
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AppealStatus | "">("");
  const [selectedAppealId, setSelectedAppealId] = useState<string | null>(null);

  const listQuery = useDepartmentAppeals({
    page,
    limit,
    search,
    status,
  });
  const committeesQuery = useAppealCommittees();
  const reviewersQuery = useAppealReviewers();
  const detailQuery = useAppealDetail(selectedAppealId);

  const items = listQuery.data?.items ?? [];
  const hasActiveFilters = Boolean(search.trim() || status);

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        title="Department Result Appeals"
        description="Screen submitted appeals, assign Examiner Committees, record component-level decisions, authorize Module 10 corrections, and manage closure."
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search by reference, student, ID, or group..."
        filters={
          <FilterMenu
            value={status}
            defaultValue=""
            onValueChange={(val) => {
              setPage(1);
              setStatus(val as AppealStatus | "");
            }}
            options={[
              { value: "", label: "All Statuses" },
              ...APPEAL_STATUS_FILTER_OPTIONS,
            ]}
            label="Status"
            ariaLabel="Filter by appeal status"
            searchPlaceholder="Filter status..."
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
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPage(1);
                  setSearch("");
                  setStatus("");
                }}
                className="rounded-none"
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="border border-[#E2E8F0] bg-white">
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                <TableHead className="font-semibold text-[#0F172A]">Reference</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Student</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Group</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Components</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Committee</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Correction</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Submitted</TableHead>
                <TableHead className="w-16 text-right font-semibold text-[#0F172A]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((appeal) => (
                <TableRow key={appeal.id} className="border-[#E2E8F0] hover:bg-[#F0F9FF]">
                  <TableCell className="font-mono text-sm text-[#334155]">
                    <SearchHighlight text={appeal.referenceCode ?? "—"} query={search} />
                  </TableCell>
                  <TableCell className="font-medium text-[#0F172A]">
                    <div
                      className="max-w-[11rem] truncate"
                      title={appeal.studentName}
                    >
                      <SearchHighlight text={appeal.studentName} query={search} />
                    </div>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    <div
                      className="max-w-[10rem] truncate"
                      title={appeal.groupName ?? undefined}
                    >
                      <SearchHighlight
                        text={appeal.groupName ?? "—"}
                        query={search}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    <div
                      className="max-w-[14rem] truncate"
                      title={appeal.challengedComponents
                        .map((c) => APPEAL_COMPONENT_LABELS[c])
                        .join(", ")}
                    >
                      {appeal.challengedComponents
                        .map((c) => APPEAL_COMPONENT_LABELS[c])
                        .join(", ")}
                    </div>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    <div
                      className="max-w-[12rem] truncate"
                      title={appeal.assignedCommitteeName ?? "Unassigned"}
                    >
                      {appeal.assignedCommitteeName ?? "Unassigned"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <AppealStatusBadge status={appeal.status} />
                  </TableCell>
                  <TableCell>
                    <AppealCorrectionBadge status={appeal.correctionStatus} />
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDateTime(appeal.submittedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionMenu
                      ariaLabel={`Actions for ${appeal.referenceCode ?? appeal.studentName}`}
                      items={[
                        {
                          label: "Review Appeal",
                          icon: <ClipboardCheck className="size-4" />,
                          onClick: () => setSelectedAppealId(appeal.id),
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {listQuery.data ? (
            <DataPagination
              pagination={{
                page: listQuery.data.page,
                limit: listQuery.data.limit,
                total: listQuery.data.total,
                totalPages: listQuery.data.totalPages,
              }}
              label="appeals"
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          ) : null}
        </div>
      )}

      <SideDrawer
        open={Boolean(selectedAppealId)}
        onClose={() => setSelectedAppealId(null)}
        size="lg"
        title={detailQuery.data?.referenceCode ?? "Appeal Review"}
        subtitle="Department Head screening, decision, and Module 10 correction control"
        badge={
          detailQuery.data ? (
            <AppealStatusBadge status={detailQuery.data.status} />
          ) : null
        }
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedAppealId(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {detailQuery.isPending ? (
          <DrawerSkeleton rows={6} />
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
