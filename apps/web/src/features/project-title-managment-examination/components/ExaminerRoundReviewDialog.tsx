"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib";
import {
  DashboardSkeleton,
  ErrorAlert,
  FormField,
  LoadingButton,
} from "@/shared/components";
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
  isSubmitting: boolean;
  onClose: () => void;
  onDecisionTypeChange: (type: TitleDecisionType) => void;
  onSelectTitle: (titleId: string) => void;
  onFeedbackChange: (val: string) => void;
  onTitleCommentChange: (titleId: string, val: string) => void;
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
  isSubmitting,
  onClose,
  onDecisionTypeChange,
  onSelectTitle,
  onFeedbackChange,
  onTitleCommentChange,
  onSubmitDecision,
}: ExaminerRoundReviewDialogProps) {
  const round = detail?.round;
  const isDecided = Boolean(round?.decision);
  const priorRounds =
    detail?.history.filter((h) => h.id !== round?.id) ?? [];

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-none border-border-default bg-bg-surface">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-text-primary">
            {round
              ? `${round.group.name} — Round ${round.roundNumber}`
              : "Title Round Examination"}
          </DialogTitle>
          <DialogDescription className="text-sm text-text-secondary">
            Review all three proposed titles and attachments, then approve one title or reject all three with feedback.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <DashboardSkeleton />
        ) : error ? (
          <ErrorAlert error={error} title="Could not load submission round" />
        ) : round ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border border-border-default bg-bg-main/60 px-4 py-2.5 text-sm">
              <span className="text-text-body">
                Academic Cycle:{" "}
                <strong className="text-text-primary">
                  {round.group.academicCycle.name}
                </strong>
              </span>
              <TitleStatusBadge kind="round" status={round.status} />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {round.titles.map((item) => {
                const isSelected =
                  decisionType === "APPROVED" && selectedTitleId === item.id;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col justify-between gap-3 border p-3",
                      isSelected
                        ? "border-success bg-success/10"
                        : "border-border-default bg-bg-surface",
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase text-text-secondary">
                          Option {item.slotIndex}
                        </span>
                        <TitleStatusBadge kind="title" status={item.status} />
                      </div>
                      <h4 className="text-sm font-semibold text-text-primary">
                        {item.title}
                      </h4>
                      <p className="text-xs text-text-body">{item.description}</p>
                    </div>

                    <div className="space-y-2">
                      <TitlePdfActions
                        titleId={item.id}
                        fileName={item.fileName}
                        fileSizeBytes={item.fileSizeBytes}
                        hasFile={item.hasFile}
                      />

                      {!isDecided ? (
                        <>
                          <textarea
                            rows={2}
                            value={titleComments[item.id] ?? ""}
                            placeholder="Optional comment for this title..."
                            onChange={(e) =>
                              onTitleCommentChange(item.id, e.target.value)
                            }
                            className="w-full rounded-none border border-border-default px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-brand-primary"
                          />
                          {decisionType === "APPROVED" ? (
                            <Button
                              type="button"
                              variant={isSelected ? "default" : "outline"}
                              size="sm"
                              onClick={() => onSelectTitle(item.id)}
                              className={cn(
                                "h-8 w-full rounded-none text-xs cursor-pointer",
                                isSelected
                                  ? "bg-success text-success-foreground hover:bg-success/90"
                                  : "border-border-default text-text-primary hover:bg-bg-active",
                              )}
                            >
                              {isSelected ? "Selected for Approval" : "Select This Title"}
                            </Button>
                          ) : null}
                        </>
                      ) : item.reviewComment ? (
                        <p className="border-t border-border-default pt-1.5 text-xs text-text-error">
                          <span className="font-medium">Comment: </span>
                          {item.reviewComment}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {!isDecided ? (
              <div className="space-y-4 border border-border-default p-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={decisionType === "APPROVED" ? "default" : "outline"}
                    onClick={() => onDecisionTypeChange("APPROVED")}
                    className={cn(
                      "rounded-none cursor-pointer",
                      decisionType === "APPROVED"
                        ? "bg-accent text-accent-foreground hover:bg-accent/90"
                        : "border-border-default text-text-primary",
                    )}
                  >
                    Approve One Title
                  </Button>
                  <Button
                    type="button"
                    variant={decisionType === "REJECTED_ALL" ? "default" : "outline"}
                    onClick={() => onDecisionTypeChange("REJECTED_ALL")}
                    className={cn(
                      "rounded-none cursor-pointer",
                      decisionType === "REJECTED_ALL"
                        ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        : "border-border-default text-text-primary",
                    )}
                  >
                    Reject All Three
                  </Button>
                </div>

                <FormField
                  label="Round Decision Feedback"
                  htmlFor="examiner-round-feedback"
                  required={decisionType === "REJECTED_ALL"}
                >
                  <textarea
                    id="examiner-round-feedback"
                    rows={3}
                    value={feedback}
                    maxLength={2000}
                    placeholder={
                      decisionType === "REJECTED_ALL"
                        ? "Explain why all three titles were rejected so the group can revise..."
                        : "Optional approval guidance for the group..."
                    }
                    onChange={(e) => onFeedbackChange(e.target.value)}
                    className="w-full rounded-none border border-border-default px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
                  />
                </FormField>

                {decisionError ? (
                  <ErrorAlert error={new Error(decisionError)} title="Decision required" />
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="rounded-none border-border-default text-text-primary cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <LoadingButton
                    type="button"
                    isLoading={isSubmitting}
                    loadingText="Recording decision..."
                    onClick={onSubmitDecision}
                    className={cn(
                      "text-white",
                      decisionType === "APPROVED"
                        ? "bg-brand-primary hover:bg-brand-hover"
                        : "bg-destructive hover:bg-destructive/90",
                    )}
                  >
                    {decisionType === "APPROVED"
                      ? "Confirm Title Approval"
                      : "Confirm Reject All Three"}
                  </LoadingButton>
                </div>
              </div>
            ) : round.decision?.feedback ? (
              <div className="border border-border-default bg-bg-active p-3 text-sm text-text-primary">
                <span className="font-semibold">Recorded Feedback: </span>
                {round.decision.feedback}
              </div>
            ) : null}

            {priorRounds.length > 0 ? (
              <div className="space-y-2 border-t border-border-default pt-4">
                <h3 className="text-sm font-semibold text-text-primary">
                  Prior Rounds for This Group
                </h3>
                <TitleHistoryList rounds={priorRounds} />
              </div>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
