"use client";

import { useState } from "react";
import { LoadingButton } from "@/shared/components";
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

export function EvaluationEditor({
  report,
  members,
  ratingScale,
  disabled = false,
}: EvaluationEditorProps) {
  const [values, setValues] = useState<Record<string, EvaluationState>>(() =>
    initialEvaluations(report),
  );
  const [error, setError] = useState<string | null>(null);
  const saveMutation = useSaveEvaluations(report.id);

  const updateField = (
    studentId: string,
    key: keyof EvaluationState,
    value: string,
  ) => {
    setValues((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] ?? emptyEvaluation()), [key]: value },
    }));
  };

  const handleSave = async () => {
    setError(null);
    const evaluations: EvaluationPayloadItem[] = [];

    for (const member of members) {
      const entry = values[member.studentId] ?? emptyEvaluation();
      const hasContent = Object.values(entry).some((value) => value.trim());
      if (!hasContent) {
        continue;
      }
      if (!entry.feedback.trim()) {
        setError(
          `Feedback is required for ${member.firstName} ${member.lastName}.`,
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
      setError("Enter at least one student evaluation before saving.");
      return;
    }

    try {
      await saveMutation.mutateAsync({ evaluations });
    } catch (saveError) {
      setError(getFriendlyErrorMessage(saveError));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-[#0F172A]">
            Individual Student Evaluations
          </h4>
          <p className="text-xs text-[#64748B]">
            Evaluate every active group member before submitting the report.
          </p>
        </div>
        {!disabled ? (
          <LoadingButton
            type="button"
            isLoading={saveMutation.isPending}
            onClick={handleSave}
            className="h-9 rounded-none bg-[#3A5578] px-3 text-xs font-medium text-white hover:bg-[#2D4565]"
          >
            Save Evaluations
          </LoadingButton>
        ) : null}
      </div>

      {error ? (
        <p className="border border-[#FECACA] bg-[#FEF2F2] p-2 text-xs text-[#DC2626]">
          {error}
        </p>
      ) : null}

      {members.length === 0 ? (
        <p className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#64748B]">
          This group has no active students to evaluate.
        </p>
      ) : (
        <div className="space-y-4">
          {members.map((member) => {
            const entry = values[member.studentId] ?? emptyEvaluation();
            const fieldId = `eval-${member.studentId}`;
            return (
              <fieldset
                key={member.studentId}
                disabled={disabled}
                className="space-y-3 border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <legend className="px-1 text-sm font-semibold text-[#0F172A]">
                  {member.firstName} {member.lastName}
                  {member.studentNumber ? ` (${member.studentNumber})` : ""}
                  {member.isLeader ? " — Leader" : ""}
                </legend>

                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  <label className="space-y-1 text-xs font-medium text-[#334155]">
                    <span>Completed Work</span>
                    <textarea
                      id={`${fieldId}-completed`}
                      rows={2}
                      value={entry.completedWork}
                      onChange={(e) =>
                        updateField(
                          member.studentId,
                          "completedWork",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-none border border-[#E2E8F0] bg-white px-2 py-1.5 text-sm text-[#0F172A]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-[#334155]">
                    <span>Incomplete Work</span>
                    <textarea
                      id={`${fieldId}-incomplete`}
                      rows={2}
                      value={entry.incompleteWork}
                      onChange={(e) =>
                        updateField(
                          member.studentId,
                          "incompleteWork",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-none border border-[#E2E8F0] bg-white px-2 py-1.5 text-sm text-[#0F172A]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-[#334155]">
                    <span>Accomplishments</span>
                    <textarea
                      id={`${fieldId}-accomplishments`}
                      rows={2}
                      value={entry.accomplishments}
                      onChange={(e) =>
                        updateField(
                          member.studentId,
                          "accomplishments",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-none border border-[#E2E8F0] bg-white px-2 py-1.5 text-sm text-[#0F172A]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-[#334155]">
                    <span>Challenges</span>
                    <textarea
                      id={`${fieldId}-challenges`}
                      rows={2}
                      value={entry.challenges}
                      onChange={(e) =>
                        updateField(
                          member.studentId,
                          "challenges",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-none border border-[#E2E8F0] bg-white px-2 py-1.5 text-sm text-[#0F172A]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                  <label className="space-y-1 text-xs font-medium text-[#334155]">
                    <span>Advisor Feedback *</span>
                    <textarea
                      id={`${fieldId}-feedback`}
                      rows={2}
                      value={entry.feedback}
                      onChange={(e) =>
                        updateField(
                          member.studentId,
                          "feedback",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-none border border-[#E2E8F0] bg-white px-2 py-1.5 text-sm text-[#0F172A]"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium text-[#334155]">
                    <span>Additional Comments</span>
                    <textarea
                      id={`${fieldId}-comments`}
                      rows={2}
                      value={entry.comments}
                      onChange={(e) =>
                        updateField(
                          member.studentId,
                          "comments",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-none border border-[#E2E8F0] bg-white px-2 py-1.5 text-sm text-[#0F172A]"
                    />
                  </label>
                  {ratingScale?.enabled ? (
                    <label className="space-y-1 text-xs font-medium text-[#334155]">
                      <span>{ratingScale.label} *</span>
                      <select
                        id={`${fieldId}-rating`}
                        value={entry.rating}
                        onChange={(e) =>
                          updateField(
                            member.studentId,
                            "rating",
                            e.target.value,
                          )
                        }
                        className="h-9 w-full rounded-none border border-[#E2E8F0] bg-white px-2 text-sm text-[#0F172A]"
                      >
                        <option value="">Select rating</option>
                        {ratingScale.options.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </div>
              </fieldset>
            );
          })}
        </div>
      )}
    </div>
  );
}
