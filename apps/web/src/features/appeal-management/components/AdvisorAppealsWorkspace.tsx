"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebounce } from "@/hooks";
import {
  DataPagination,
  EmptyState,
  ErrorAlert,
  FilterMenu,
  FormSkeleton,
  LoadingButton,
  PageHeader,
  RowActionMenu,
  SearchHighlight,
  SideDrawer,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { formatDateTime } from "@/shared/utils/date.util";
import { APPEAL_STATUS_FILTER_OPTIONS } from "../constants/appeal.constants";
import {
  useAdvisorDisputes,
  useAppealDetail,
  useInvalidateAppeals,
} from "../hooks/useAppeals";
import { appealService } from "../services/appeal.service";
import type { AppealStatus } from "../types/appeal.types";
import { AppealDocumentsSection } from "./AppealDocumentsSection";
import { AppealStatusBadge } from "./AppealStatusBadge";

export function AdvisorAppealsWorkspace() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AppealStatus | "">("");
  const debouncedSearch = useDebounce(search, 300);

  const query = useAdvisorDisputes({
    page,
    limit,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status ? { status } : {}),
  });
  const invalidate = useInvalidateAppeals();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clarification, setClarification] = useState("");
  const [busy, setBusy] = useState(false);

  const detailQuery = useAppealDetail(selectedId);
  const items = query.data?.items ?? [];
  const detail = detailQuery.data;
  const hasActiveFilters = Boolean(search.trim() || status);

  const advisorComponent = detail?.components.find(
    (c) => c.componentType === "ADVISOR_EVALUATION",
  );

  const handleSubmit = async () => {
    if (!detail || clarification.trim().length < 15) {
      notify.error("Provide a clear clarification (minimum 15 characters).");
      return;
    }
    setBusy(true);
    try {
      await appealService.submitAdvisorClarification(detail.id, clarification.trim());
      setClarification("");
      await invalidate();
      notify.success("Advisor clarification submitted.");
    } catch (err) {
      notify.error(getFriendlyErrorMessage(err, "Unable to submit clarification."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        title="Advisor Evaluation Disputes"
        description="Provide factual clarification and evidence for Advisor Evaluation appeals. Original advisors cannot independently approve corrections to their own evaluations."
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search by reference, student, or group..."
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

      {query.isPending ? (
        <TableSkeleton />
      ) : query.isError ? (
        <ErrorAlert
          title="Unable to load advisor disputes"
          error={getFriendlyErrorMessage(query.error)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No advisor evaluation disputes"
          description={
            hasActiveFilters
              ? "No advisor evaluation disputes match your current search or filter."
              : "Appeals disputing Advisor Evaluation criteria for your supervised groups will appear here."
          }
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
                <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Submitted</TableHead>
                <TableHead className="w-16 text-right font-semibold text-[#0F172A]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((appeal) => (
                <TableRow key={appeal.id} className="border-[#E2E8F0] hover:bg-[#F0F9FF]">
                  <TableCell className="font-mono text-sm text-[#334155]">
                    <SearchHighlight
                      text={appeal.referenceCode ?? "—"}
                      query={debouncedSearch}
                    />
                  </TableCell>
                  <TableCell className="font-medium text-[#0F172A]">
                    <div
                      className="max-w-[13rem] truncate"
                      title={appeal.studentName}
                    >
                      <SearchHighlight
                        text={appeal.studentName}
                        query={debouncedSearch}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-[#334155]">
                    <div
                      className="max-w-[12rem] truncate"
                      title={appeal.groupName ?? undefined}
                    >
                      <SearchHighlight
                        text={appeal.groupName ?? "—"}
                        query={debouncedSearch}
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    <AppealStatusBadge status={appeal.status} />
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDateTime(appeal.submittedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActionMenu
                      ariaLabel={`Actions for ${appeal.referenceCode ?? appeal.studentName}`}
                      items={[
                        {
                          label: "View & Clarify",
                          icon: <Eye className="size-4" />,
                          onClick: () => setSelectedId(appeal.id),
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {query.data ? (
            <DataPagination
              pagination={{
                page: query.data.page,
                limit: query.data.limit,
                total: query.data.total,
                totalPages: query.data.totalPages,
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
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        size="md"
        title={detail?.referenceCode ?? "Advisor Clarification"}
        subtitle="Provide clarification only (conflict-of-interest safeguard active)"
        badge={detail ? <AppealStatusBadge status={detail.status} /> : null}
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedId(null)}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {detailQuery.isPending ? (
          <FormSkeleton fields={4} />
        ) : !detail || !advisorComponent ? (
          <ErrorAlert title="Not found" error="Unable to load advisor evaluation dispute." />
        ) : (
          <div className="space-y-4">
            <div className="border border-border-default bg-bg-main p-3 text-sm">
              <p className="font-semibold text-text-primary">
                Disputed CP1–CP6 Criteria:{" "}
                {advisorComponent.advisorCriteria.join(", ") || "—"}
              </p>
              <p className="mt-1 text-text-body">{advisorComponent.explanation}</p>
            </div>

            {advisorComponent.advisorClarification && (
              <div className="border-t border-[#E2E8F0] pt-3 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  Your Submitted Clarification
                </p>
                <p className="mt-1 text-[#0F172A]">
                  {advisorComponent.advisorClarification}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">
                Supporting Documents
              </h3>
              <AppealDocumentsSection appealId={detail.id} documents={detail.documents} />
            </div>

            <div className="space-y-2 border-t border-border-default pt-3">
              <label className="block text-sm font-semibold text-text-primary">
                Submit / Update Clarification
              </label>
              <textarea
                rows={4}
                value={clarification}
                onChange={(e) => setClarification(e.target.value)}
                placeholder="Provide factual clarification referencing supervision logs and CP1–CP6 rubric evidence..."
                className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
              />
              <LoadingButton
                isLoading={busy}
                loadingText="Submitting..."
                className="rounded-none bg-accent text-white"
                onClick={() => void handleSubmit()}
              >
                Submit Clarification
              </LoadingButton>
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
