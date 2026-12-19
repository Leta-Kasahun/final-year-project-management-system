"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Breadcrumbs,
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
  TableSkeleton,
} from "@/shared/components";
import { ADVISOR_EVALUATION_STATUS_LABELS } from "../constants/advisor-evaluation.constants";
import {
  useAdvisorEvaluationDetail,
  useAdvisorEvaluationHistory,
  useAdvisorEvaluations,
  useApproveAdvisorEvaluation,
  useReturnAdvisorEvaluation,
} from "../hooks/useAdvisorEvaluations";
import type { AdvisorEvaluationStatus } from "../types/advisor-evaluation.types";
import { resolveEffectiveGroupId } from "../utils/advisor-evaluation-state";
import { AdvisorEvaluationStatusBadge } from "./AdvisorEvaluationStatusBadge";
import { DepartmentHeadEvaluationReviewPanel } from "./DepartmentHeadEvaluationReviewPanel";

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "" },
  { label: ADVISOR_EVALUATION_STATUS_LABELS.DRAFT, value: "DRAFT" },
  { label: ADVISOR_EVALUATION_STATUS_LABELS.SUBMITTED, value: "SUBMITTED" },
  { label: ADVISOR_EVALUATION_STATUS_LABELS.RETURNED, value: "RETURNED" },
  { label: ADVISOR_EVALUATION_STATUS_LABELS.APPROVED, value: "APPROVED" },
] as const;

function parseStatusParam(value: string | null): AdvisorEvaluationStatus | "" {
  switch (value) {
    case "DRAFT":
    case "SUBMITTED":
    case "RETURNED":
    case "APPROVED":
      return value;
    default:
      return "";
  }
}

export function DepartmentHeadEvaluationWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [statusFilter, setStatusFilter] = useState<AdvisorEvaluationStatus | "">(
    () => parseStatusParam(searchParams.get("status")),
  );
  const [groupSearch, setGroupSearch] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    () => searchParams.get("group"),
  );
  const [returnReason, setReturnReason] = useState("");
  const [returnValidationError, setReturnValidationError] = useState<string>();
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [returnErrorMsg, setReturnErrorMsg] = useState<string | null>(null);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [approveErrorMsg, setApproveErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const next = new URLSearchParams();
    if (statusFilter) next.set("status", statusFilter);
    if (selectedGroupId) next.set("group", selectedGroupId);
    const queryStr = next.toString();
    const target = queryStr ? `${pathname}?${queryStr}` : pathname;
    router.replace(target, { scroll: false });
  }, [statusFilter, selectedGroupId, pathname, router]);

  const {
    data: listData,
    isLoading,
    isError: isListError,
    error: listError,
    refetch: refetchList,
  } = useAdvisorEvaluations(statusFilter ? { status: statusFilter } : undefined);

  const normalizedSearch = groupSearch.trim().toLowerCase();
  const filteredItems = (listData?.items ?? []).filter(
    (item) =>
      !normalizedSearch ||
      item.groupName.toLowerCase().includes(normalizedSearch) ||
      item.advisorName.toLowerCase().includes(normalizedSearch) ||
      item.academicCycleName.toLowerCase().includes(normalizedSearch),
  );

  const effectiveGroupId = resolveEffectiveGroupId(selectedGroupId, filteredItems);

  const {
    data: detail,
    isLoading: isDetailLoading,
    isError: isDetailError,
    error: detailError,
    refetch: refetchDetail,
  } = useAdvisorEvaluationDetail(effectiveGroupId);
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    error: historyError,
  } = useAdvisorEvaluationHistory(effectiveGroupId);

  const approveMutation = useApproveAdvisorEvaluation(effectiveGroupId ?? "");
  const returnMutation = useReturnAdvisorEvaluation(effectiveGroupId ?? "");

  function handleOpenApproveDialog() {
    setApproveErrorMsg(null);
    setErrorMsg(null);
    setApproveDialogOpen(true);
  }

  async function handleApprove() {
    if (!detail || !effectiveGroupId || detail.groupId !== effectiveGroupId) return;
    setFeedback(null);
    setApproveErrorMsg(null);
    try {
      await approveMutation.mutateAsync(detail.version);
      setApproveDialogOpen(false);
      setFeedback("Evaluation approved successfully.");
    } catch (err) {
      setApproveErrorMsg(err instanceof Error ? err.message : "Approval failed.");
    }
  }

  function handleOpenReturnDialog() {
    setReturnValidationError(undefined);
    setReturnErrorMsg(null);
    setErrorMsg(null);
    setReturnDialogOpen(true);
  }

  async function handleReturn() {
    if (!detail || !effectiveGroupId || detail.groupId !== effectiveGroupId) return;
    const trimmed = returnReason.trim();
    if (!trimmed) {
      setReturnValidationError("A return reason is required so the advisor knows what to revise.");
      return;
    }
    setFeedback(null);
    setReturnErrorMsg(null);
    setReturnValidationError(undefined);
    try {
      await returnMutation.mutateAsync({
        expectedVersion: detail.version,
        reason: trimmed,
      });
      setReturnDialogOpen(false);
      setReturnReason("");
      setFeedback("Evaluation returned to Advisor for correction.");
    } catch (err) {
      setReturnErrorMsg(err instanceof Error ? err.message : "Return failed.");
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      <Breadcrumbs items={[{ label: "Advisor Evaluation Review" }]} />

      <header className="border border-border-default bg-bg-surface p-6">
        <div className="space-y-1">
          <h1 className="text-h2">Advisor Evaluation Review</h1>
          <p className="text-sm text-text-body">
            Review submitted advisor evaluations, verify CP1–CP6 marks, and approve or return for correction.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <aside aria-label="Department advisor evaluations" className="space-y-3 border border-border-default bg-bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">
              Evaluations
            </h2>
            {!isLoading && !isListError && (
              <span className="text-xs text-text-secondary">{filteredItems.length}</span>
            )}
          </div>
          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-secondary" />
              <Input
                aria-label="Search groups or advisors"
                value={groupSearch}
                onChange={(event) => setGroupSearch(event.target.value)}
                placeholder="Search group, advisor, or cycle..."
                className="h-9 rounded-none border-border-default pl-8 text-sm"
              />
            </div>
            <FilterSelect
              value={statusFilter}
              ariaLabel="Evaluation status"
              onValueChange={(value) => {
                setStatusFilter(value as AdvisorEvaluationStatus | "");
                setSelectedGroupId(null);
                setFeedback(null);
                setErrorMsg(null);
              }}
              options={STATUS_OPTIONS}
              placeholder="All Statuses"
              searchPlaceholder="Filter statuses..."
            />
          </div>
          {isLoading ? (
            <TableSkeleton rows={3} />
          ) : isListError ? (
            <div className="space-y-2">
              <ErrorAlert title="Evaluations unavailable" error={listError} />
              <Button variant="outline" size="sm" className="rounded-none" onClick={() => void refetchList()}>
                Retry
              </Button>
            </div>
          ) : !filteredItems.length ? (
            <p className="text-sm text-text-secondary">
              {listData?.items.length ? "No matching evaluations found." : "No evaluations found."}
            </p>
          ) : (
            <ul className="max-h-[32rem] space-y-2 overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const isSelected = effectiveGroupId === item.groupId;
                return (
                  <li key={item.groupId}>
                    <button
                      type="button"
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => {
                        setSelectedGroupId(item.groupId);
                        setFeedback(null);
                        setErrorMsg(null);
                      }}
                      className={`w-full cursor-pointer border p-3 text-left text-sm transition-colors ${
                        isSelected
                          ? "border-brand-primary bg-bg-active"
                          : "border-border-default bg-bg-surface hover:bg-bg-hover"
                      }`}
                    >
                      <div className="font-medium text-text-primary">{item.groupName}</div>
                      <div className="text-xs text-text-secondary">Advisor: {item.advisorName}</div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
                        <span>{item.academicCycleName}</span>
                        <AdvisorEvaluationStatusBadge status={item.status} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <div className="min-w-0 space-y-5 lg:col-span-2">
          {isDetailLoading ? (
            <TableSkeleton rows={4} />
          ) : isDetailError ? (
            <div className="space-y-3 border border-border-default bg-bg-surface p-6">
              <ErrorAlert title="Evaluation unavailable" error={detailError} />
              <Button variant="outline" className="rounded-none" onClick={() => void refetchDetail()}>
                Retry evaluation
              </Button>
            </div>
          ) : !detail ? (
            <div className="border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
              Select an evaluation from the list to review.
            </div>
          ) : (
            <DepartmentHeadEvaluationReviewPanel
              detail={detail}
              historyItems={historyData?.items ?? []}
              isHistoryLoading={isHistoryLoading}
              historyError={historyError}
              errorMessage={errorMsg}
              feedbackMessage={feedback}
              isApproving={approveMutation.isPending}
              isReturning={returnMutation.isPending}
              onApprove={handleOpenApproveDialog}
              onOpenReturn={handleOpenReturnDialog}
            />
          )}
        </div>
      </div>

      <Dialog
        open={approveDialogOpen}
        onOpenChange={(open) => {
          if (!approveMutation.isPending) {
            setApproveDialogOpen(open);
            if (!open) setApproveErrorMsg(null);
          }
        }}
      >
        <DialogContent className="rounded-none sm:max-w-md" showCloseButton={!approveMutation.isPending}>
          <DialogHeader>
            <DialogTitle>Approve Advisor Evaluation</DialogTitle>
            <DialogDescription>
              Approving <strong>{detail?.groupName}</strong> (v{detail?.version}) will lock these marks for final grade calculation.
            </DialogDescription>
          </DialogHeader>
          {approveErrorMsg && <ErrorAlert title="Approval failed" error={approveErrorMsg} />}
          <DialogFooter className="rounded-none bg-bg-main">
            <Button
              type="button"
              variant="outline"
              disabled={approveMutation.isPending}
              onClick={() => setApproveDialogOpen(false)}
              className="rounded-none"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              isLoading={approveMutation.isPending}
              loadingText="Approving…"
              onClick={() => void handleApprove()}
              className="rounded-none bg-brand-primary text-primary-foreground hover:bg-brand-hover"
            >
              Confirm Approval
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={returnDialogOpen}
        onOpenChange={(open) => {
          if (!returnMutation.isPending) {
            setReturnDialogOpen(open);
            if (!open) {
              setReturnValidationError(undefined);
              setReturnErrorMsg(null);
            }
          }
        }}
      >
        <DialogContent className="rounded-none sm:max-w-md" showCloseButton={!returnMutation.isPending}>
          <DialogHeader>
            <DialogTitle>Return Evaluation for Correction</DialogTitle>
            <DialogDescription>
              Provide a clear reason for returning <strong>{detail?.groupName}</strong> (v{detail?.version}) to the Advisor.
            </DialogDescription>
          </DialogHeader>
          <FormField
            label="Return reason"
            htmlFor="dept-head-return-reason"
            required
            error={returnValidationError}
          >
            <textarea
              id="dept-head-return-reason"
              rows={4}
              value={returnReason}
              disabled={returnMutation.isPending}
              aria-invalid={Boolean(returnValidationError)}
              onChange={(event) => {
                setReturnReason(event.target.value);
                if (returnValidationError && event.target.value.trim()) {
                  setReturnValidationError(undefined);
                }
              }}
              placeholder="Explain what the advisor needs to review or correct..."
              className="w-full rounded-none border border-border-default bg-bg-surface p-2.5 text-sm text-text-primary focus-visible:border-brand-primary focus-visible:outline-none"
            />
          </FormField>
          {returnErrorMsg && <ErrorAlert title="Return failed" error={returnErrorMsg} />}
          <DialogFooter className="rounded-none bg-bg-main">
            <Button
              type="button"
              variant="outline"
              disabled={returnMutation.isPending}
              onClick={() => setReturnDialogOpen(false)}
              className="rounded-none"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              variant="destructive"
              isLoading={returnMutation.isPending}
              loadingText="Returning…"
              onClick={() => void handleReturn()}
              className="rounded-none"
            >
              Confirm Return
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
