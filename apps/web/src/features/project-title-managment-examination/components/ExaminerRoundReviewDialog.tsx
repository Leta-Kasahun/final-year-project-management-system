"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib";
import {
  ErrorAlert,
  FormField,
  FormSkeleton,
  LoadingButton,
  SideDrawer,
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

  const headerTabs =
    round && !isLoading && !error ? (
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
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
                  ? "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
                  : isPicked
                    ? "border-[#48B5E8]/60 bg-white text-[#0F172A]"
                    : "border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F0F9FF] hover:text-[#0F172A]",
              )}
            >
              <span>Option {item.slotIndex}</span>
              {isPicked ? <Check className="size-3.5 text-[#279FD8]" /> : null}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setStep(decisionStepIndex)}
          className={cn(
            "cursor-pointer border px-2 py-2 text-xs font-medium transition-colors",
            isDecisionStep
              ? "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
              : "border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F0F9FF] hover:text-[#0F172A]",
          )}
        >
          Decision
        </button>
      </div>
    ) : null;

  const footerBar =
    round && !isLoading && !error ? (
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={safeStep === 0 || isSubmitting}
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A]"
        >
          <ChevronLeft className="size-4" />
          <span>Previous</span>
        </Button>

        <span className="text-xs font-medium text-[#64748B]">
          Step {safeStep + 1} of {totalSteps}
        </span>

        {!isDecisionStep ? (
          <Button
            type="button"
            onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
            className="h-9 cursor-pointer rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8]"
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
              "h-9 px-5 text-white",
              decisionType === "APPROVED"
                ? "bg-[#48B5E8] hover:bg-[#279FD8]"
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
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A]"
          >
            Close
          </Button>
        )}
      </div>
    ) : null;

  return (
    <SideDrawer
      open={open}
      onClose={onClose}
      size="lg"
      title={
        round
          ? `${round.group.name} — Round ${round.roundNumber}`
          : "Title Round Examination"
      }
      subtitle={
        round
          ? `${round.group.academicCycle.name}${
              round.submittedAt
                ? ` · Submitted ${formatDisplayDate(round.submittedAt)}`
                : ""
            }`
          : "Review each proposed title step by step, then record your decision."
      }
      badge={
        round ? <TitleStatusBadge kind="round" status={round.status} /> : null
      }
      headerExtra={headerTabs}
      footer={footerBar}
    >
      {isLoading ? (
        <FormSkeleton fields={4} />
      ) : error ? (
        <ErrorAlert error={error} title="Could not load submission round" />
      ) : round && currentOption ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="rounded-none border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
              >
                Option {currentOption.slotIndex} of {titles.length}
              </Badge>
              <TitleStatusBadge kind="title" status={currentOption.status} />
            </div>

            {!isDecided && decisionType === "APPROVED" ? (
              <Button
                type="button"
                variant={
                  selectedTitleId === currentOption.id ? "default" : "outline"
                }
                size="sm"
                onClick={() => onSelectTitle(currentOption.id)}
                className={cn(
                  "h-9 cursor-pointer rounded-none px-3.5 text-xs font-medium",
                  selectedTitleId === currentOption.id
                    ? "bg-[#48B5E8] text-white hover:bg-[#279FD8]"
                    : "border-[#E2E8F0] text-[#0F172A] hover:bg-[#F0F9FF]",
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
            <h3 className="text-lg font-semibold text-[#0F172A]">
              {currentOption.title}
            </h3>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#334155]">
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
                className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#48B5E8]"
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
                <span className="text-sm font-semibold text-[#0F172A]">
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
                        ? "bg-[#48B5E8] text-white hover:bg-[#279FD8]"
                        : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F0F9FF]",
                    )}
                  >
                    Approve One Title
                  </Button>
                  <Button
                    type="button"
                    variant={
                      decisionType === "REJECTED_ALL" ? "default" : "outline"
                    }
                    onClick={() => onDecisionTypeChange("REJECTED_ALL")}
                    className={cn(
                      "h-10 cursor-pointer rounded-none text-sm font-medium",
                      decisionType === "REJECTED_ALL"
                        ? "bg-[#DC2626] text-white hover:bg-[#DC2626]/90"
                        : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F0F9FF]",
                    )}
                  >
                    Reject All Three
                  </Button>
                </div>
              </div>

              {decisionType === "APPROVED" ? (
                <div className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                    Select Approved Title
                  </span>
                  <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0]">
                    {titles.map((item, idx) => {
                      const isPicked = selectedTitleId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors",
                            isPicked
                              ? "bg-[#EAF7FE] text-[#0F172A]"
                              : "bg-white hover:bg-[#F0F9FF]",
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectTitle(item.id)}
                            className="min-w-0 flex-1 cursor-pointer text-left"
                          >
                            <span className="text-xs font-semibold text-[#64748B]">
                              Option {item.slotIndex}
                            </span>
                            <p className="truncate text-sm font-medium text-[#0F172A]">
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
                  className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#48B5E8]"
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
                <span className="text-sm font-semibold text-[#0F172A]">
                  Recorded Committee Decision
                </span>
                <TitleStatusBadge kind="round" status={round.status} />
              </div>

              {round.decision?.feedback ? (
                <div className="border border-[#E2E8F0] bg-[#EAF7FE] p-3.5 text-sm text-[#0F172A]">
                  {round.decision.feedback}
                </div>
              ) : (
                <p className="text-sm text-[#64748B]">
                  No round-level feedback recorded.
                </p>
              )}

              {round.decision ? (
                <p className="text-xs text-[#64748B]">
                  Decided by {round.decision.decidedBy.firstName}{" "}
                  {round.decision.decidedBy.lastName} on{" "}
                  {formatDisplayDate(round.decision.decidedAt)}
                </p>
              ) : null}
            </div>
          )}

          {priorRounds.length > 0 ? (
            <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Prior Rounds ({priorRounds.length})
              </h3>
              <TitleHistoryList rounds={priorRounds} />
            </div>
          ) : null}
        </div>
      ) : null}
    </SideDrawer>
  );
}
