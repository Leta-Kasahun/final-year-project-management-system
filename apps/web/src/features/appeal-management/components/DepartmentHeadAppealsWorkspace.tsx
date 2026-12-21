"use client";

import { useState } from "react";
import { ClipboardCheck, RotateCcw } from "lucide-react";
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
  EmptyState,
  ErrorAlert,
  FilterMenu,
  FormSkeleton,
  PageHeader,
  RowActionMenu,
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
        actions={
          hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setPage(1);
                setSearch("");
                setStatus("");
              }}
              className="text-xs text-[#64748B] hover:text-[#0F172A]"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </Button>
          ) : null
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
        <div className="border border-[#E2E8F0] bg-white">
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                <TableHead className="font-semibold text-[#0F172A]">Reference</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Student</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Components</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Committee</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Correction</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Submitted</TableHead>
                <TableHead className="text-right font-semibold text-[#0F172A]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((appeal) => (
                <TableRow key={appeal.id} className="hover:bg-[#F0F9FF]">
                  <TableCell className="font-medium text-text-primary">
                    <SearchHighlight text={appeal.referenceCode ?? "—"} query={search} />
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-text-primary">
                      <SearchHighlight text={appeal.studentName} query={search} />
                    </p>
                    <p className="text-xs text-text-secondary">
                      {appeal.studentUniversityId ?? "—"} &middot; {appeal.groupName ?? "—"}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-text-body">
                    {appeal.challengedComponents
                      .map((c) => APPEAL_COMPONENT_LABELS[c])
                      .join(", ")}
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    {appeal.assignedCommitteeName ?? "Unassigned"}
                  </TableCell>
                  <TableCell>
                    <AppealStatusBadge status={appeal.status} />
                  </TableCell>
                  <TableCell>
                    <AppealCorrectionBadge status={appeal.correctionStatus} />
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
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
          <FormSkeleton fields={4} />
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
