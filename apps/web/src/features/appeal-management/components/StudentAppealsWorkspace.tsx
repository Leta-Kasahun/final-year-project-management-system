"use client";

import { useState } from "react";
import { AlertCircle, Clock, Eye, FilePlus2, Upload } from "lucide-react";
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
import {
  APPEAL_ACCEPTED_EXTENSIONS,
  APPEAL_COMPONENT_LABELS,
  APPEAL_MAX_FILES_TOTAL,
  APPEAL_STATUS_FILTER_OPTIONS,
} from "../constants/appeal.constants";
import {
  useAppealDetail,
  useEligibleResults,
  useInvalidateAppeals,
  useMyAppeals,
} from "../hooks/useAppeals";
import { appealService } from "../services/appeal.service";
import type { AppealStatus, EligibleResultDto } from "../types/appeal.types";
import { AppealDocumentsSection } from "./AppealDocumentsSection";
import { AppealHistoryTimeline } from "./AppealHistoryTimeline";
import { AppealCorrectionBadge, AppealStatusBadge } from "./AppealStatusBadge";
import { StudentAppealSubmissionForm } from "./StudentAppealSubmissionForm";

export function StudentAppealsWorkspace() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AppealStatus | "">("");
  const debouncedSearch = useDebounce(search, 300);

  const eligibleQuery = useEligibleResults();
  const appealsQuery = useMyAppeals({
    page,
    limit,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status ? { status } : {}),
  });
  const invalidate = useInvalidateAppeals();

  const [selectedForNew, setSelectedForNew] = useState<EligibleResultDto | null>(null);
  const [selectedAppealId, setSelectedAppealId] = useState<string | null>(null);
  const detailQuery = useAppealDetail(selectedAppealId);

  const [infoResponse, setInfoResponse] = useState("");
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [responding, setResponding] = useState(false);

  const handleInfoResponse = async (appealId: string) => {
    if (infoResponse.trim().length < 10) {
      notify.error("Please provide a clear response (minimum 10 characters).");
      return;
    }
    setResponding(true);
    try {
      if (extraFiles.length > 0) {
        await appealService.uploadDocuments(appealId, extraFiles);
      }
      await appealService.submitInfoResponse(appealId, infoResponse.trim());
      setInfoResponse("");
      setExtraFiles([]);
      await invalidate();
      notify.success("Additional information submitted.");
    } catch (err) {
      notify.error(getFriendlyErrorMessage(err, "Failed to submit response."));
    } finally {
      setResponding(false);
    }
  };

  if (eligibleQuery.isPending || appealsQuery.isPending) {
    return <TableSkeleton />;
  }

  const eligibleResults = eligibleQuery.data ?? [];
  const myAppeals = appealsQuery.data?.items ?? [];
  const detail = detailQuery.data;
  const hasActiveFilters = Boolean(search.trim() || status);

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Student Result Appeals"
        description="Submit a formal appeal within 7 calendar days of result publication and track review progress."
      />

      {eligibleQuery.isError && (
        <ErrorAlert
          title="Unable to load published results"
          error={getFriendlyErrorMessage(eligibleQuery.error)}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-h4">Appeal Eligibility & Deadlines</h2>
        {eligibleResults.length === 0 ? (
          <EmptyState
            title="No published results available"
            description="Only officially published final results are eligible for appeal."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {eligibleResults.map((res) => (
              <div
                key={res.finalResultId}
                className="flex flex-col justify-between gap-4 border border-border-default bg-bg-surface p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-text-primary">
                        {res.projectTitle ?? res.groupName}
                      </h3>
                      <p className="text-xs text-text-secondary">
                        {res.academicCycleName} &middot; {res.groupName}
                      </p>
                    </div>
                    <span className="border border-brand-primary/40 bg-bg-active px-2.5 py-1 text-xs font-semibold tabular-nums text-accent">
                      Total: {res.totalMark ?? "—"} / 100
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                    <span>Published: {formatDateTime(res.publishedAt)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" aria-hidden="true" />
                      Deadline: {formatDateTime(res.deadlineAt)}
                    </span>
                  </div>

                  {res.ineligibilityReason && (
                    <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      {res.ineligibilityReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  {res.existingAppealId ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      onClick={() => setSelectedAppealId(res.existingAppealId)}
                    >
                      View Appeal ({res.existingAppealStatus?.replaceAll("_", " ")})
                    </Button>
                  ) : res.eligible ? (
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
                      onClick={() => setSelectedForNew(res)}
                    >
                      <FilePlus2 className="size-3.5" aria-hidden="true" />
                      <span>Submit Appeal ({res.daysRemaining}d left)</span>
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-h4">My Submitted Appeals</h2>
        <TableToolbar
          search={search}
          onSearchChange={(val) => {
            setPage(1);
            setSearch(val);
          }}
          searchPlaceholder="Search by reference..."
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
        {myAppeals.length === 0 ? (
          <EmptyState
            title="No appeals submitted"
            description={
              hasActiveFilters
                ? "No submitted appeals match your current search or filter."
                : "Any formal appeals you submit will appear here for tracking."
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
                  <TableHead className="font-semibold text-[#0F172A]">Components</TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">M10 Correction</TableHead>
                  <TableHead className="font-semibold text-[#0F172A]">Submitted</TableHead>
                  <TableHead className="w-16 text-right font-semibold text-[#0F172A]">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myAppeals.map((appeal) => (
                  <TableRow key={appeal.id} className="border-[#E2E8F0] hover:bg-[#F0F9FF]">
                    <TableCell className="font-mono text-sm text-[#334155]">
                      <SearchHighlight
                        text={appeal.referenceCode ?? "—"}
                        query={debouncedSearch}
                      />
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
                        ariaLabel={`Actions for ${appeal.referenceCode ?? "appeal"}`}
                        items={[
                          {
                            label: "Track Appeal",
                            icon: <Eye className="size-4" />,
                            onClick: () => setSelectedAppealId(appeal.id),
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {appealsQuery.data ? (
              <DataPagination
                pagination={{
                  page: appealsQuery.data.page,
                  limit: appealsQuery.data.limit,
                  total: appealsQuery.data.total,
                  totalPages: appealsQuery.data.totalPages,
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
      </section>

      <SideDrawer
        open={Boolean(selectedForNew)}
        onClose={() => setSelectedForNew(null)}
        size="lg"
        title="Submit Formal Result Appeal"
        subtitle={
          selectedForNew
            ? `${selectedForNew.projectTitle ?? selectedForNew.groupName} · ${selectedForNew.academicCycleName}`
            : undefined
        }
      >
        {selectedForNew ? (
          <StudentAppealSubmissionForm
            inDrawer
            result={selectedForNew}
            onCancel={() => setSelectedForNew(null)}
            onSuccess={(appealId) => {
              setSelectedForNew(null);
              setSelectedAppealId(appealId);
            }}
          />
        ) : null}
      </SideDrawer>

      <SideDrawer
        open={Boolean(selectedAppealId)}
        onClose={() => setSelectedAppealId(null)}
        size="lg"
        title={detail?.referenceCode ?? "Appeal Details"}
        subtitle="Official appeal record and status updates"
        badge={detail ? <AppealStatusBadge status={detail.status} /> : null}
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
        ) : !detail ? (
          <ErrorAlert title="Not found" error="Unable to load appeal details." />
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <AppealStatusBadge status={detail.status} />
              <AppealCorrectionBadge status={detail.correctionStatus} />
            </div>

            {detail.finalDecisionExplanation && (
              <div className="border-t border-[#E2E8F0] pt-4 text-sm first:border-t-0 first:pt-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  Final Decision Explanation
                </p>
                <p className="mt-1 text-[#0F172A]">{detail.finalDecisionExplanation}</p>
              </div>
            )}

            {detail.status === "RETURNED_FOR_INFORMATION" && (
              <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                <p className="text-sm font-semibold text-[#0F172A]">
                  Additional Information Requested
                </p>
                {detail.infoRequests[0] && (
                  <p className="text-sm text-[#334155]">{detail.infoRequests[0].message}</p>
                )}
                <textarea
                  rows={3}
                  value={infoResponse}
                  onChange={(e) => setInfoResponse(e.target.value)}
                  placeholder="Provide your requested clarification..."
                  className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
                />
                {detail.documents.length < APPEAL_MAX_FILES_TOTAL && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 border border-border-default bg-bg-surface px-3 py-1.5 text-xs font-medium rounded-none">
                    <Upload className="size-3.5" aria-hidden="true" />
                    <span>
                      Attach Additional Files ({APPEAL_MAX_FILES_TOTAL - detail.documents.length} remaining)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept={APPEAL_ACCEPTED_EXTENSIONS}
                      onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))}
                      className="sr-only"
                    />
                  </label>
                )}
                {extraFiles.length > 0 && (
                  <p className="text-xs text-text-secondary">
                    Selected: {extraFiles.map((f) => f.name).join(", ")}
                  </p>
                )}
                <LoadingButton
                  isLoading={responding}
                  loadingText="Sending..."
                  className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
                  onClick={() => void handleInfoResponse(detail.id)}
                >
                  Submit Response
                </LoadingButton>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">
                Challenged Components
              </h3>
              {detail.components.map((comp) => (
                <div
                  key={comp.id}
                  className="space-y-1 border border-border-default bg-bg-main p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-text-primary">
                      {comp.label} ({comp.originalMark ?? "—"} / {comp.maxMark})
                    </span>
                    {comp.decision && (
                      <span className="text-xs font-semibold text-accent">
                        {comp.decision}
                        {comp.revisedMark !== null ? ` → ${comp.revisedMark}` : ""}
                      </span>
                    )}
                  </div>
                  {comp.advisorCriteria.length > 0 && (
                    <p className="text-xs text-text-secondary">
                      Disputed criteria: {comp.advisorCriteria.join(", ")}
                    </p>
                  )}
                  <p className="text-text-body">{comp.explanation}</p>
                  {comp.decisionReason && (
                    <p className="border-t border-border-default pt-1.5 text-xs text-text-primary">
                      <strong>Decision reason:</strong> {comp.decisionReason}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {detail.correctionStatus === "COMPLETED" && detail.currentResultSnapshot && (
              <div className="border border-[#3A5578] bg-[#EAF0F6] p-3 text-sm text-[#0F172A]">
                <p className="font-semibold">
                  Corrected Result Confirmed (Module 10 v{detail.correctionResultVersion})
                </p>
                <p className="mt-1 text-xs">
                  New Total: {detail.currentResultSnapshot.totalMark} / 100
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">
                Supporting Documents ({detail.documents.length} / {APPEAL_MAX_FILES_TOTAL})
              </h3>
              <AppealDocumentsSection appealId={detail.id} documents={detail.documents} />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">Status History</h3>
              <AppealHistoryTimeline history={detail.history} />
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
