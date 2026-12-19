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
import { Breadcrumbs, ErrorAlert, LoadingButton, TableSkeleton } from "@/shared/components";
import {
  useAdvisorEvaluationDetail,
  useAdvisorEvaluationHistory,
  useAdvisorEvaluations,
  useSaveAdvisorEvaluationDraft,
  useSubmitAdvisorEvaluation,
} from "../hooks/useAdvisorEvaluations";
import {
  buildSaveDraftPayload,
  buildStudentInputsFromDetail,
  hasUnsavedEvaluationChanges,
  resolveCp6InputFromDetail,
  resolveEffectiveGroupId,
  type StudentCriteriaOverrides,
  validateEvaluationInputs,
} from "../utils/advisor-evaluation-state";
import { AdvisorEvaluationDetailPanel } from "./AdvisorEvaluationDetailPanel";
import { AdvisorEvaluationHistory } from "./AdvisorEvaluationHistory";
import { AdvisorEvaluationStatusBadge } from "./AdvisorEvaluationStatusBadge";

export function AdvisorEvaluationWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    data: listData,
    isLoading: isListLoading,
    isError: isListError,
    error: listError,
    refetch: refetchList,
  } = useAdvisorEvaluations();

  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    () => searchParams.get("group"),
  );
  const [groupSearch, setGroupSearch] = useState("");
  const [pendingGroupSwitchId, setPendingGroupSwitchId] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cp6Override, setCp6Override] = useState<string | null>(null);
  const [studentOverrides, setStudentOverrides] = useState<StudentCriteriaOverrides>({});

  const effectiveGroupId = resolveEffectiveGroupId(selectedGroupId, listData?.items);

  useEffect(() => {
    const next = new URLSearchParams();
    if (selectedGroupId) next.set("group", selectedGroupId);
    const queryStr = next.toString();
    const target = queryStr ? `${pathname}?${queryStr}` : pathname;
    router.replace(target, { scroll: false });
  }, [selectedGroupId, pathname, router]);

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

  const saveMutation = useSaveAdvisorEvaluationDraft(effectiveGroupId ?? "");
  const submitMutation = useSubmitAdvisorEvaluation(effectiveGroupId ?? "");

  const cp6Input = resolveCp6InputFromDetail(detail, cp6Override);
  const studentInputs = buildStudentInputsFromDetail(detail, studentOverrides);
  const hasUnsavedChanges = Boolean(detail?.canEdit) && hasUnsavedEvaluationChanges(cp6Override, studentOverrides);
  const validation = detail
    ? validateEvaluationInputs(detail, cp6Input, studentInputs, false)
    : { students: {}, hasErrors: false };

  const normalizedSearch = groupSearch.trim().toLowerCase();
  const filteredGroups = (listData?.items ?? []).filter(
    (item) =>
      !normalizedSearch ||
      item.groupName.toLowerCase().includes(normalizedSearch) ||
      item.academicCycleName.toLowerCase().includes(normalizedSearch),
  );

  function applyGroupSelection(nextGroupId: string) {
    setSelectedGroupId(nextGroupId);
    setCp6Override(null);
    setStudentOverrides({});
    setFeedbackMessage(null);
    setErrorMessage(null);
    setConfirmSubmitOpen(false);
    setPendingGroupSwitchId(null);
  }

  function handleSelectGroup(nextGroupId: string) {
    if (nextGroupId === effectiveGroupId) return;
    if (hasUnsavedChanges) {
      setPendingGroupSwitchId(nextGroupId);
      return;
    }
    applyGroupSelection(nextGroupId);
  }

  async function handleSaveDraft() {
    if (!detail || !effectiveGroupId || detail.groupId !== effectiveGroupId) return;
    const draftValidation = validateEvaluationInputs(detail, cp6Input, studentInputs, false);
    if (draftValidation.hasErrors) {
      setErrorMessage(draftValidation.firstError ?? "Correct invalid criterion scores before saving.");
      return;
    }
    setErrorMessage(null);
    setFeedbackMessage(null);
    try {
      await saveMutation.mutateAsync(buildSaveDraftPayload(detail, cp6Input, studentInputs));
      setCp6Override(null);
      setStudentOverrides({});
      setFeedbackMessage("Draft saved successfully.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save draft evaluation.");
    }
  }

  function handleOpenSubmit() {
    if (!detail || !effectiveGroupId || detail.groupId !== effectiveGroupId) return;
    if (hasUnsavedChanges) {
      setErrorMessage("Save your draft changes before submitting the evaluation.");
      return;
    }
    const submitValidation = validateEvaluationInputs(detail, cp6Input, studentInputs, true);
    if (submitValidation.hasErrors) {
      setErrorMessage(
        submitValidation.firstError ?? "All CP1–CP6 criteria must be completed before submitting.",
      );
      return;
    }
    setErrorMessage(null);
    setConfirmSubmitOpen(true);
  }

  async function handleConfirmSubmit() {
    if (!detail || !effectiveGroupId || detail.groupId !== effectiveGroupId) return;
    setErrorMessage(null);
    setFeedbackMessage(null);
    try {
      await submitMutation.mutateAsync(detail.version);
      setConfirmSubmitOpen(false);
      setCp6Override(null);
      setStudentOverrides({});
      setFeedbackMessage("Evaluation submitted for Department Head review.");
    } catch (err) {
      setConfirmSubmitOpen(false);
      setErrorMessage(err instanceof Error ? err.message : "Failed to submit evaluation.");
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      <Breadcrumbs items={[{ label: "Advisor Evaluations" }]} />

      <header className="space-y-1 border border-border-default bg-bg-surface p-6">
        <h1 className="text-h2">Advisor Final Evaluations</h1>
        <p className="text-sm text-text-body">
          Score CP1–CP5 per student and shared CP6 team performance (up to 2 decimal places) for Department Head approval.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <aside aria-label="Assigned project groups" className="space-y-3 border border-border-default bg-bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-accent">
              Assigned Groups
            </h2>
            {!isListLoading && !isListError && (
              <span className="text-xs text-text-secondary">{filteredGroups.length}</span>
            )}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-secondary" />
            <Input
              aria-label="Search assigned groups"
              value={groupSearch}
              onChange={(event) => setGroupSearch(event.target.value)}
              placeholder="Filter groups..."
              className="h-9 rounded-none border-border-default pl-8 text-sm"
            />
          </div>
          {isListLoading ? (
            <TableSkeleton rows={3} />
          ) : isListError ? (
            <div className="space-y-2">
              <ErrorAlert title="Groups unavailable" error={listError} />
              <Button variant="outline" size="sm" className="rounded-none" onClick={() => void refetchList()}>
                Retry
              </Button>
            </div>
          ) : !filteredGroups.length ? (
            <p className="text-sm text-text-secondary">
              {listData?.items.length ? "No matching assigned groups." : "No assigned groups found."}
            </p>
          ) : (
            <ul className="max-h-[32rem] space-y-2 overflow-y-auto pr-1">
              {filteredGroups.map((item) => {
                const isSelected = effectiveGroupId === item.groupId;
                return (
                  <li key={item.groupId}>
                    <button
                      type="button"
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => handleSelectGroup(item.groupId)}
                      className={`w-full cursor-pointer border p-3 text-left text-sm transition-colors ${
                        isSelected
                          ? "border-brand-primary bg-bg-active"
                          : "border-border-default bg-bg-surface hover:bg-bg-hover"
                      }`}
                    >
                      <div className="font-medium text-text-primary">{item.groupName}</div>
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

        <div className="min-w-0 space-y-5 lg:col-span-3">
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
              Select an assigned group to begin scoring.
            </div>
          ) : (
            <AdvisorEvaluationDetailPanel
              key={effectiveGroupId ?? detail.groupId}
              detail={detail}
              cp6Input={cp6Input}
              setCp6Input={(value) => {
                setCp6Override(value);
                setErrorMessage(null);
              }}
              studentInputs={studentInputs}
              setStudentInputs={(updater) => {
                setStudentOverrides(updater);
                setErrorMessage(null);
              }}
              validation={validation}
              hasUnsavedChanges={hasUnsavedChanges}
              onSaveDraft={() => void handleSaveDraft()}
              onOpenSubmit={handleOpenSubmit}
              isSaving={saveMutation.isPending}
              isSubmitting={submitMutation.isPending}
              feedbackMessage={feedbackMessage}
              errorMessage={errorMessage}
            />
          )}

          <AdvisorEvaluationHistory
            items={historyData?.items ?? []}
            isLoading={isHistoryLoading}
            error={historyError}
            variant="card"
          />
        </div>
      </div>

      <Dialog open={confirmSubmitOpen && Boolean(detail)} onOpenChange={setConfirmSubmitOpen}>
        <DialogContent className="rounded-none sm:max-w-md" showCloseButton={!submitMutation.isPending}>
          <DialogHeader>
            <DialogTitle>Confirm Evaluation Submission</DialogTitle>
            <DialogDescription>
              Submitting freezes the active student roster for{" "}
              <strong>{detail?.groupName}</strong> and locks this evaluation (v{detail?.version}) for Department Head review.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="rounded-none bg-bg-main">
            <Button
              type="button"
              variant="outline"
              disabled={submitMutation.isPending}
              onClick={() => setConfirmSubmitOpen(false)}
              className="rounded-none"
            >
              Cancel
            </Button>
            <LoadingButton
              type="button"
              isLoading={submitMutation.isPending}
              loadingText="Submitting…"
              onClick={() => void handleConfirmSubmit()}
              className="rounded-none bg-brand-primary text-primary-foreground hover:bg-brand-hover"
            >
              Confirm Submit
            </LoadingButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pendingGroupSwitchId)}
        onOpenChange={(open) => {
          if (!open) setPendingGroupSwitchId(null);
        }}
      >
        <DialogContent className="rounded-none sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Unsaved Evaluation Changes</DialogTitle>
            <DialogDescription>
              You have unsaved marks for <strong>{detail?.groupName}</strong>. Switching groups will discard these unsaved edits.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="rounded-none bg-bg-main">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingGroupSwitchId(null)}
              className="rounded-none"
            >
              Stay on Current Group
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (pendingGroupSwitchId) applyGroupSelection(pendingGroupSwitchId);
              }}
              className="rounded-none"
            >
              Discard & Switch Group
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
