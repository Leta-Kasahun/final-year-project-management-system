"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import { useSaveEvaluations } from "../hooks";
import type {
  EvaluationPayloadItem,
  SupervisionGroupMember,
  WeeklyRatingScale,
  WeeklyReportDetail,
} from "../types";

interface EvaluationEditorProps {
  report: WeeklyReportDetail;
  members: SupervisionGroupMember[];
  ratingScale: WeeklyRatingScale | undefined;
  disabled?: boolean;
}

interface EvaluationState {
  completedWork: string;
  incompleteWork: string;
  accomplishments: string;
  challenges: string;
  rating: string;
  feedback: string;
  comments: string;
}

function initialEvaluations(
  report: WeeklyReportDetail,
): Record<string, EvaluationState> {
  const state: Record<string, EvaluationState> = {};
  for (const evaluation of report.evaluations) {
    state[evaluation.studentId] = {
      completedWork: evaluation.completedWork ?? "",
      incompleteWork: evaluation.incompleteWork ?? "",
      accomplishments: evaluation.accomplishments ?? "",
      challenges: evaluation.challenges ?? "",
      rating: evaluation.rating !== null ? String(evaluation.rating) : "",
      feedback: evaluation.feedback,
      comments: evaluation.comments ?? "",
    };
  }
  return state;
}

function emptyEvaluation(): EvaluationState {
  return {
    completedWork: "",
    incompleteWork: "",
    accomplishments: "",
    challenges: "",
    rating: "",
    feedback: "",
    comments: "",
  };
}

function hasDetailContent(entry: EvaluationState): boolean {
  return Boolean(
    entry.completedWork.trim() ||
    entry.incompleteWork.trim() ||
    entry.accomplishments.trim() ||
    entry.challenges.trim() ||
    entry.comments.trim(),
  );
}

export function EvaluationEditor({
  report,
  members,
  ratingScale,
  disabled = false,
}: EvaluationEditorProps) {
  const [values, setValues] = useState<Record<string, EvaluationState>>(() =>
    initialEvaluations(report),
  );
  const [expandedDetails, setExpandedDetails] = useState<
    Record<string, boolean>
  >(() => {
    const initial: Record<string, boolean> = {};
    const seeded = initialEvaluations(report);
    for (const [studentId, entry] of Object.entries(seeded)) {
      if (hasDetailContent(entry)) {
        initial[studentId] = true;
      }
    }
    return initial;
  });
  const [error, setError] = useState<string | null>(null);
  const saveMutation = useSaveEvaluations(report.id);

  const ratingOptions = (ratingScale?.options ?? []).map((opt) => ({
    value: String(opt.value),
    label: opt.label,
  }));

  const updateField = (
    studentId: string,
    key: keyof EvaluationState,
    value: string,
  ) => {
    setValues((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] ?? emptyEvaluation()), [key]: value },
    }));
    setError(null);
  };

  const toggleDetails = (studentId: string) => {
    setExpandedDetails((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));
  };

  const readyCount = members.filter((member) => {
    const entry = values[member.studentId] ?? emptyEvaluation();
    if (!entry.feedback.trim()) return false;
    if (ratingScale?.enabled && !entry.rating) return false;
    return true;
  }).length;

  const handleSave = async () => {
    setError(null);
    const evaluations: EvaluationPayloadItem[] = [];

    for (const member of members) {
      const entry = values[member.studentId] ?? emptyEvaluation();
      if (!entry.feedback.trim()) {
        setError(
          `Advisor feedback is required for every active member (missing for ${member.firstName} ${member.lastName}).`,
        );
        return;
      }
      if (ratingScale?.enabled && !entry.rating) {
        setError(
          `Select a rating for ${member.firstName} ${member.lastName}.`,
        );
        return;
      }
      evaluations.push({
        studentId: member.studentId,
        ...(entry.completedWork.trim()
          ? { completedWork: entry.completedWork.trim() }
          : {}),
        ...(entry.incompleteWork.trim()
          ? { incompleteWork: entry.incompleteWork.trim() }
          : {}),
        ...(entry.accomplishments.trim()
          ? { accomplishments: entry.accomplishments.trim() }
          : {}),
        ...(entry.challenges.trim()
          ? { challenges: entry.challenges.trim() }
          : {}),
        ...(entry.rating ? { rating: Number(entry.rating) } : {}),
        feedback: entry.feedback.trim(),
        ...(entry.comments.trim() ? { comments: entry.comments.trim() } : {}),
      });
    }

    if (evaluations.length === 0) {
      setError("No active group members are available to evaluate.");
      return;
    }

    try {
      await saveMutation.mutateAsync({ evaluations });
    } catch (saveError) {
      setError(getFriendlyErrorMessage(saveError));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-border-default bg-bg-main/60 px-3.5 py-3">
        <div>
          <p className="text-sm font-semibold text-text-primary">
            Student Evaluations ({readyCount}/{members.length} ready)
          </p>
          <p className="text-xs text-text-secondary">
            Enter advisor feedback
            {ratingScale?.enabled ? " and a rating" : ""} for every active member,
            then click Save Evaluations.
          </p>
        </div>
        {!disabled ? (
          <LoadingButton
            type="button"
            size="sm"
            isLoading={saveMutation.isPending}
            onClick={handleSave}
            className="h-9 rounded-none bg-brand-primary px-4 text-xs font-medium text-white hover:bg-brand-hover"
          >
            Save All Evaluations
          </LoadingButton>
        ) : null}
      </div>

      {error ? (
        <ErrorAlert
          error={error}
          title="Could not save student evaluations"
          onDismiss={() => setError(null)}
        />
      ) : null}

      {members.length === 0 ? (
        <p className="border border-border-default bg-bg-main p-4 text-sm text-text-secondary">
          No active students found in this project group.
        </p>
      ) : (
        <div className="space-y-3">
          {members.map((member) => {
            const entry = values[member.studentId] ?? emptyEvaluation();
            const isComplete =
              Boolean(entry.feedback.trim()) &&
              (!ratingScale?.enabled || Boolean(entry.rating));
            const detailsOpen = Boolean(expandedDetails[member.studentId]);

            return (
              <div
                key={member.studentId}
                className="space-y-3 border border-border-default bg-bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-text-primary">
                      {member.firstName} {member.lastName}
                    </p>
                    {member.isLeader ? (
                      <Badge
                        variant="outline"
                        className="rounded-none border-brand-primary bg-[#EAF7FE] px-1.5 py-0 text-[11px] font-medium text-[#279FD8]"
                      >
                        Leader
                      </Badge>
                    ) : null}
                    {member.studentNumber ? (
                      <span className="text-xs text-text-secondary">
                        {member.studentNumber}
                      </span>
                    ) : null}
                  </div>
                  <Badge
                    variant="outline"
                    className={`rounded-none px-2 py-0.5 text-[11px] font-medium ${isComplete
                      ? "border-[#10B981] bg-[#ECFDF5] text-[#059669]"
                      : "border-border-default bg-bg-main text-text-secondary"
                      }`}
                  >
                    {isComplete ? "Ready" : "Feedback required"}
                  </Badge>
                </div>

                <div
                  className={
                    ratingScale?.enabled
                      ? "grid grid-cols-1 gap-3 md:grid-cols-3"
                      : "grid grid-cols-1 gap-3"
                  }
                >
                  <div className={ratingScale?.enabled ? "md:col-span-2" : ""}>
                    <FormField
                      label="Advisor Feedback"
                      htmlFor={`eval-feedback-${member.studentId}`}
                      required
                    >
                      <textarea
                        id={`eval-feedback-${member.studentId}`}
                        rows={2}
                        disabled={disabled}
                        value={entry.feedback}
                        onChange={(e) =>
                          updateField(
                            member.studentId,
                            "feedback",
                            e.target.value,
                          )
                        }
                        placeholder="Individual contribution, quality, and next-week expectation..."
                        className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none disabled:bg-bg-main"
                      />
                    </FormField>
                  </div>

                  {ratingScale?.enabled ? (
                    <FormField
                      label={ratingScale.label}
                      htmlFor={`eval-rating-${member.studentId}`}
                      required
                    >
                      <FilterSelect
                        ariaLabel={`${member.firstName} ${member.lastName} ${ratingScale.label}`}
                        value={entry.rating}
                        onValueChange={(value) =>
                          updateField(member.studentId, "rating", value)
                        }
                        options={ratingOptions}
                        placeholder="Select rating"
                        className="sm:w-full"
                      />
                    </FormField>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => toggleDetails(member.studentId)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
                >
                  {detailsOpen ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )}
                  {detailsOpen
                    ? "Hide optional work breakdown"
                    : "Add optional work breakdown (completed, challenges, notes)"}
                </button>

                {detailsOpen ? (
                  <div className="grid grid-cols-1 gap-3 border-t border-border-default pt-3 md:grid-cols-2">
                    <FormField
                      label="Completed Work"
                      htmlFor={`eval-completed-${member.studentId}`}
                    >
                      <textarea
                        id={`eval-completed-${member.studentId}`}
                        rows={2}
                        disabled={disabled}
                        value={entry.completedWork}
                        onChange={(e) =>
                          updateField(
                            member.studentId,
                            "completedWork",
                            e.target.value,
                          )
                        }
                        placeholder="Tasks or sections delivered"
                        className="w-full rounded-none border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none disabled:bg-bg-main"
                      />
                    </FormField>

                    <FormField
                      label="Incomplete Work"
                      htmlFor={`eval-incomplete-${member.studentId}`}
                    >
                      <textarea
                        id={`eval-incomplete-${member.studentId}`}
                        rows={2}
                        disabled={disabled}
                        value={entry.incompleteWork}
                        onChange={(e) =>
                          updateField(
                            member.studentId,
                            "incompleteWork",
                            e.target.value,
                          )
                        }
                        placeholder="Pending deliverables"
                        className="w-full rounded-none border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none disabled:bg-bg-main"
                      />
                    </FormField>

                    <FormField
                      label="Accomplishments"
                      htmlFor={`eval-accomplishments-${member.studentId}`}
                    >
                      <textarea
                        id={`eval-accomplishments-${member.studentId}`}
                        rows={2}
                        disabled={disabled}
                        value={entry.accomplishments}
                        onChange={(e) =>
                          updateField(
                            member.studentId,
                            "accomplishments",
                            e.target.value,
                          )
                        }
                        placeholder="Key strengths or milestones"
                        className="w-full rounded-none border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none disabled:bg-bg-main"
                      />
                    </FormField>

                    <FormField
                      label="Challenges"
                      htmlFor={`eval-challenges-${member.studentId}`}
                    >
                      <textarea
                        id={`eval-challenges-${member.studentId}`}
                        rows={2}
                        disabled={disabled}
                        value={entry.challenges}
                        onChange={(e) =>
                          updateField(
                            member.studentId,
                            "challenges",
                            e.target.value,
                          )
                        }
                        placeholder="Blockers or risks"
                        className="w-full rounded-none border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none disabled:bg-bg-main"
                      />
                    </FormField>

                    <div className="md:col-span-2">
                      <FormField
                        label="Additional Comments"
                        htmlFor={`eval-comments-${member.studentId}`}
                      >
                        <textarea
                          id={`eval-comments-${member.studentId}`}
                          rows={2}
                          disabled={disabled}
                          value={entry.comments}
                          onChange={(e) =>
                            updateField(
                              member.studentId,
                              "comments",
                              e.target.value,
                            )
                          }
                          placeholder="Private notes or follow-up reminders"
                          className="w-full rounded-none border border-border-default bg-bg-surface px-2.5 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none disabled:bg-bg-main"
                        />
                      </FormField>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

