"use client";

import { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib";
import {
  DashboardSkeleton,
  ErrorAlert,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type { TitleDecisionType, TitleRoundDetailResponse } from "../types";
import { TitleHistoryList } from "./TitleHistoryList";
import { TitlePdfActions } from "./TitlePdfActions";
import { TitleStatusBadge } from "./TitleStatusBadge";

interface ExaminerRoundReviewDialogProps {
  open: boolean;
  isLoading: boolean;
  error: unknown;
  detail?: TitleRoundDetailResponse | undefined;
  decisionType: TitleDecisionType;
  selectedTitleId: string;
  feedback: string;
  titleComments: Record<string, string>;
  decisionError: string | null;
  submissionError?: unknown;
  isSubmitting: boolean;
  onClose: () => void;
  onDecisionTypeChange: (type: TitleDecisionType) => void;
  onSelectTitle: (titleId: string) => void;
  onFeedbackChange: (val: string) => void;
  onTitleCommentChange: (titleId: string, val: string) => void;
  onClearDecisionError: () => void;
  onSubmitDecision: () => void;
}

export function ExaminerRoundReviewDialog({
  open,
  isLoading,
  error,
  detail,
  decisionType,
  selectedTitleId,
  feedback,
  titleComments,
  decisionError,
  submissionError,
  isSubmitting,
  onClose,
  onDecisionTypeChange,
  onSelectTitle,
  onFeedbackChange,
  onTitleCommentChange,
  onClearDecisionError,
  onSubmitDecision,
}: ExaminerRoundReviewDialogProps) {
  const [step, setStep] = useState(0);

  const round = detail?.round;
  const titles = round?.titles ?? [];
  const totalOptionSteps = titles.length;
  const decisionStepIndex = totalOptionSteps;
  const totalSteps = totalOptionSteps + 1;
  const safeStep = Math.min(step, Math.max(0, totalSteps - 1));
  const isDecisionStep = safeStep === decisionStepIndex;

  const isDecided = Boolean(round?.decision);
  const priorRounds = detail?.history.filter((h) => h.id !== round?.id) ?? [];
  const currentOption = !isDecisionStep ? titles[safeStep] : undefined;
  const selectedOption = titles.find((t) => t.id === selectedTitleId);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-2xl flex-col border-l border-border-default bg-bg-surface text-sm text-text-primary shadow-xl outline-none duration-150 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
        >
          <div className="shrink-0 border-b border-border-default bg-bg-surface px-6 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="text-lg font-semibold text-text-primary">
                  {round
                    ? `${round.group.name} — Round ${round.roundNumber}`
                    : "Title Round Examination"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-sm text-text-secondary">
                  {round
                    ? `${round.group.academicCycle.name}${
                        round.submittedAt
                          ? ` · Submitted ${formatDisplayDate(round.submittedAt)}`
                          : ""
                      }`
                    : "Review each proposed title step by step, then record your decision."}
                </DialogDescription>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {round ? (
                  <TitleStatusBadge kind="round" status={round.status} />
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="cursor-pointer rounded-none text-text-secondary hover:text-text-primary"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            {round && !isLoading && !error ? (
              <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {titles.map((item, idx) => {
                  const isActive = safeStep === idx;
                  const isPicked =
                    decisionType === "APPROVED" && selectedTitleId === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStep(idx)}
                      className={cn(
                        "flex cursor-pointer items-center justify-center gap-1.5 border px-2 py-2 text-xs font-medium transition-colors",
                        isActive
                          ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                          : isPicked
                            ? "border-brand-primary/60 bg-bg-surface text-text-primary"
                            : "border-border-default bg-secondary text-text-secondary hover:bg-bg-hover hover:text-text-primary",
                      )}
                    >
                      <span>Option {item.slotIndex}</span>
                      {isPicked ? (
                        <Check className="size-3.5 text-[#279FD8]" />
                      ) : null}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setStep(decisionStepIndex)}
                  className={cn(
                    "cursor-pointer border px-2 py-2 text-xs font-medium transition-colors",
                    isDecisionStep
                      ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                      : "border-border-default bg-secondary text-text-secondary hover:bg-bg-hover hover:text-text-primary",
                  )}
                >
                  Decision
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {isLoading ? (
              <DashboardSkeleton />
            ) : error ? (
              <ErrorAlert
                error={error}
                title="Could not load submission round"
              />
            ) : round && currentOption ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-3">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="rounded-none border-border-default bg-secondary text-xs font-semibold text-text-primary"
                    >
                      Option {currentOption.slotIndex} of {titles.length}
                    </Badge>
                    <TitleStatusBadge
                      kind="title"
                      status={currentOption.status}
                    />
                  </div>

                  {!isDecided && decisionType === "APPROVED" ? (
                    <Button
                      type="button"
                      variant={
                        selectedTitleId === currentOption.id
                          ? "default"
                          : "outline"
                      }
                      size="sm"
                      onClick={() => onSelectTitle(currentOption.id)}
                      className={cn(
                        "h-9 cursor-pointer rounded-none px-3.5 text-xs font-medium",
                        selectedTitleId === currentOption.id
                          ? "bg-brand-primary text-white hover:bg-brand-hover"
                          : "border-border-default text-text-primary hover:bg-bg-hover",
                      )}
                    >
                      {selectedTitleId === currentOption.id ? (
                        <>
                          <Check className="size-3.5" />
                          <span>Selected for Approval</span>
                        </>
                      ) : (
                        "Select This Title"
                      )}
                    </Button>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-text-primary">
                    {currentOption.title}
                  </h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-text-body">
                    {currentOption.description}
                  </p>
                </div>

                <FormField
                  label="Concept Paper (PDF)"
                  htmlFor={`examiner-pdf-${currentOption.id}`}
                >
                  <TitlePdfActions
                    titleId={currentOption.id}
                    fileName={currentOption.fileName}
                    hasFile={currentOption.hasFile}
                  />
                </FormField>

                {!isDecided ? (
                  <FormField
                    label={`Reviewer Comment for Option ${currentOption.slotIndex} (optional)`}
                    htmlFor={`examiner-note-${currentOption.id}`}
                  >
                    <textarea
                      id={`examiner-note-${currentOption.id}`}
                      rows={3}
                      maxLength={500}
                      value={titleComments[currentOption.id] ?? ""}
                      placeholder="Add specific remarks or revision notes for this title option..."
                      onChange={(e) =>
                        onTitleCommentChange(currentOption.id, e.target.value)
                      }
                      className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
                    />
                  </FormField>
                ) : currentOption.reviewComment ? (
                  <div
                    className={cn(
                      "border-l-2 px-3 py-2.5 text-sm",
                      currentOption.status === "APPROVED"
                        ? "border-[#3A5578] bg-[#EAF0F6] text-[#0F172A]"
                        : "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
                    )}
                  >
                    <span className="font-semibold">Examiner comment: </span>
                    {currentOption.reviewComment}
                  </div>
                ) : null}
              </div>
            ) : round && isDecisionStep ? (
              <div className="space-y-5">
                {!isDecided ? (
                  <>
                    <div className="space-y-2">
                      <span className="text-sm font-semibold text-text-primary">
                        Decision Outcome
                      </span>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Button
                          type="button"
                          variant={
                            decisionType === "APPROVED" ? "default" : "outline"
                          }
                          onClick={() => onDecisionTypeChange("APPROVED")}
                          className={cn(
                            "h-10 cursor-pointer rounded-none text-sm font-medium",
                            decisionType === "APPROVED"
                              ? "bg-brand-primary text-white hover:bg-brand-hover"
                              : "border-border-default bg-bg-surface text-text-primary hover:bg-bg-hover",
                          )}
                        >
                          Approve One Title
                        </Button>
                        <Button
                          type="button"
                          variant={
                            decisionType === "REJECTED_ALL"
                              ? "default"
                              : "outline"
                          }
                          onClick={() => onDecisionTypeChange("REJECTED_ALL")}
                          className={cn(
                            "h-10 cursor-pointer rounded-none text-sm font-medium",
                            decisionType === "REJECTED_ALL"
                              ? "bg-[#DC2626] text-white hover:bg-[#DC2626]/90"
                              : "border-border-default bg-bg-surface text-text-primary hover:bg-bg-hover",
                          )}
                        >
                          Reject All Three
                        </Button>
                      </div>
                    </div>

                    {decisionType === "APPROVED" ? (
                      <div className="space-y-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                          Select Approved Title
                        </span>
                        <div className="divide-y divide-border-default border border-border-default">
                          {titles.map((item, idx) => {
                            const isPicked = selectedTitleId === item.id;
                            return (
                              <div
                                key={item.id}
                                className={cn(
                                  "flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors",
                                  isPicked
                                    ? "bg-[#EAF7FE] text-text-primary"
                                    : "bg-bg-surface hover:bg-bg-hover",
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() => onSelectTitle(item.id)}
                                  className="min-w-0 flex-1 cursor-pointer text-left"
                                >
                                  <span className="text-xs font-semibold text-text-secondary">
                                    Option {item.slotIndex}
                                  </span>
                                  <p className="truncate text-sm font-medium text-text-primary">
                                    {item.title}
                                  </p>
                                </button>
                                <div className="flex shrink-0 items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setStep(idx)}
                                    className="cursor-pointer text-xs font-medium text-[#279FD8] hover:underline"
                                  >
                                    Inspect
                                  </button>
                                  {isPicked ? (
                                    <Check className="size-4 text-[#279FD8]" />
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {selectedOption ? (
                          <p className="text-xs text-[#279FD8]">
                            Selected Option {selectedOption.slotIndex}:{" "}
                            {selectedOption.title}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <div className="border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#DC2626]">
                        All three titles will be rejected and the group will be
                        prompted to submit a revised round.
                      </div>
                    )}

                    <FormField
                      label="Round Decision Feedback"
                      htmlFor="examiner-round-feedback"
                      required={decisionType === "REJECTED_ALL"}
                    >
                      <textarea
                        id="examiner-round-feedback"
                        rows={4}
                        value={feedback}
                        maxLength={2000}
                        placeholder={
                          decisionType === "REJECTED_ALL"
                            ? "Explain why all three titles were rejected so the group can revise..."
                            : "Optional approval guidance for the group..."
                        }
                        onChange={(e) => onFeedbackChange(e.target.value)}
                        className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
                      />
                    </FormField>

                    {decisionError ? (
                      <ErrorAlert
                        error={new Error(decisionError)}
                        title="Decision required"
                        onDismiss={onClearDecisionError}
                      />
                    ) : submissionError ? (
                      <ErrorAlert
                        error={submissionError}
                        title="Unable to record decision"
                        onDismiss={onClearDecisionError}
                      />
                    ) : null}
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-text-primary">
                        Recorded Committee Decision
                      </span>
                      <TitleStatusBadge kind="round" status={round.status} />
                    </div>

                    {round.decision?.feedback ? (
                      <div className="border border-border-default bg-[#EAF7FE] p-3.5 text-sm text-text-primary">
                        {round.decision.feedback}
                      </div>
                    ) : (
                      <p className="text-sm text-text-secondary">
                        No round-level feedback recorded.
                      </p>
                    )}

                    {round.decision ? (
                      <p className="text-xs text-text-secondary">
                        Decided by {round.decision.decidedBy.firstName}{" "}
                        {round.decision.decidedBy.lastName} on{" "}
                        {formatDisplayDate(round.decision.decidedAt)}
                      </p>
                    ) : null}
                  </div>
                )}

                {priorRounds.length > 0 ? (
                  <div className="space-y-2 border-t border-border-default pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                      Prior Rounds ({priorRounds.length})
                    </h3>
                    <TitleHistoryList rounds={priorRounds} />
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {round && !isLoading && !error ? (
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border-default bg-bg-main/60 px-6 py-3.5">
              <Button
                type="button"
                variant="outline"
                disabled={safeStep === 0 || isSubmitting}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="h-10 cursor-pointer rounded-none border-border-default bg-bg-surface px-4 text-text-primary"
              >
                <ChevronLeft className="size-4" />
                <span>Previous</span>
              </Button>

              <span className="text-xs font-medium text-text-secondary">
                Step {safeStep + 1} of {totalSteps}
              </span>

              {!isDecisionStep ? (
                <Button
                  type="button"
                  onClick={() =>
                    setStep((s) => Math.min(totalSteps - 1, s + 1))
                  }
                  className="h-10 cursor-pointer rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover"
                >
                  <span>
                    {safeStep + 1 < totalOptionSteps
                      ? `Next: Option ${safeStep + 2}`
                      : "Next: Decision"}
                  </span>
                  <ChevronRight className="size-4" />
                </Button>
              ) : !isDecided ? (
                <LoadingButton
                  type="button"
                  isLoading={isSubmitting}
                  loadingText="Recording..."
                  onClick={onSubmitDecision}
                  className={cn(
                    "h-10 px-5 text-white",
                    decisionType === "APPROVED"
                      ? "bg-brand-primary hover:bg-brand-hover"
                      : "bg-[#DC2626] hover:bg-[#DC2626]/90",
                  )}
                >
                  {decisionType === "APPROVED"
                    ? "Confirm Approval"
                    : "Confirm Reject All"}
                </LoadingButton>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="h-10 cursor-pointer rounded-none border-border-default bg-bg-surface px-4 text-text-primary"
                >
                  Close
                </Button>
              )}
            </div>
          ) : null}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
