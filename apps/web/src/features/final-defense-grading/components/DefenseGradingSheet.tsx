"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import type { DefenseDetailItem } from "../types";
import {
  GRADE_MAXIMA,
  TOTAL_DEFENSE_MARKS,
  computePreviewTotal,
  type StudentGradeFormRow,
} from "../utils";
import { DefenseGradesSummaryTable } from "./DefenseGradesSummaryTable";
import { DefenseStatusBadge } from "./DefenseStatusBadge";

interface DefenseGradingSheetProps {
  defense: DefenseDetailItem;
  gradeRows: Record<string, StudentGradeFormRow>;
  gradingError: string | null;
  canGrade: boolean;
  hasUnsavedChanges?: boolean;
  isSavingDraft: boolean;
  isSubmittingGrades: boolean;
  onUpdateRow: (studentId: string, patch: Partial<StudentGradeFormRow>) => void;
  onApplyGroupMarks: (marks: {
    documentationMark: string;
    implementationMark: string;
    proposalMark: string;
  }) => void;
  onSaveDraft: () => void;
  onRequestSubmit: () => void;
}

const SCORE_FIELDS = [
  {
    key: "documentationMark",
    label: "Documentation",
    max: GRADE_MAXIMA.DOCUMENTATION,
  },
  {
    key: "implementationMark",
    label: "Implementation",
    max: GRADE_MAXIMA.IMPLEMENTATION,
  },
  { key: "proposalMark", label: "Proposal", max: GRADE_MAXIMA.PROPOSAL },
] as const;

export function DefenseGradingSheet({
  defense,
  gradeRows,
  gradingError,
  canGrade,
  hasUnsavedChanges = false,
  isSavingDraft,
  isSubmittingGrades,
  onUpdateRow,
  onApplyGroupMarks,
  onSaveDraft,
  onRequestSubmit,
}: DefenseGradingSheetProps) {
  const [groupDoc, setGroupDoc] = useState("");
  const [groupImpl, setGroupImpl] = useState("");
  const [groupProp, setGroupProp] = useState("");

  if (!canGrade) {
    return (
      <DefenseGradesSummaryTable defense={defense} gradeRows={gradeRows} />
    );
  }

  const hasEditableRows = Object.values(gradeRows).some(
    (r) => r.status !== "SUBMITTED",
  );
  const isBusy = isSavingDraft || isSubmittingGrades;
  const hasQuickFill = Boolean(groupDoc || groupImpl || groupProp);

  const handleApplyGroupMarks = () => {
    onApplyGroupMarks({
      documentationMark: groupDoc,
      implementationMark: groupImpl,
      proposalMark: groupProp,
    });
    setGroupDoc("");
    setGroupImpl("");
    setGroupProp("");
  };

  return (
    <div className="space-y-4">
      {hasEditableRows && defense.status !== "CANCELLED" ? (
        <div className="space-y-2 border border-border-default bg-bg-active/40 p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-text-primary">
            Quick Fill Shared Group Marks (Optional)
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <Input
              type="number"
              min={0}
              max={GRADE_MAXIMA.DOCUMENTATION}
              step="0.5"
              aria-label={`Shared Documentation mark out of ${GRADE_MAXIMA.DOCUMENTATION}`}
              value={groupDoc}
              onChange={(e) => setGroupDoc(e.target.value)}
              placeholder={`Documentation (/${GRADE_MAXIMA.DOCUMENTATION})`}
              className="h-9 rounded-none border-border-default bg-bg-surface text-right text-xs tabular-nums"
            />
            <Input
              type="number"
              min={0}
              max={GRADE_MAXIMA.IMPLEMENTATION}
              step="0.5"
              aria-label={`Shared Implementation mark out of ${GRADE_MAXIMA.IMPLEMENTATION}`}
              value={groupImpl}
              onChange={(e) => setGroupImpl(e.target.value)}
              placeholder={`Implementation (/${GRADE_MAXIMA.IMPLEMENTATION})`}
              className="h-9 rounded-none border-border-default bg-bg-surface text-right text-xs tabular-nums"
            />
            <Input
              type="number"
              min={0}
              max={GRADE_MAXIMA.PROPOSAL}
              step="0.5"
              aria-label={`Shared Proposal mark out of ${GRADE_MAXIMA.PROPOSAL}`}
              value={groupProp}
              onChange={(e) => setGroupProp(e.target.value)}
              placeholder={`Proposal (/${GRADE_MAXIMA.PROPOSAL})`}
              className="h-9 rounded-none border-border-default bg-bg-surface text-right text-xs tabular-nums"
            />
            <Button
              type="button"
              variant="outline"
              disabled={!hasQuickFill}
              onClick={handleApplyGroupMarks}
              className="h-9 cursor-pointer rounded-none border-brand-primary bg-bg-surface text-xs font-medium text-brand-hover hover:bg-bg-active"
            >
              Apply to Draft Rows
            </Button>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-text-primary">
              Examiner Grading Sheet (30 / 30 / 20 — Total: 80)
            </h3>
            {hasUnsavedChanges ? (
              <span className="border border-brand-primary bg-bg-active px-2 py-0.5 text-[11px] font-medium text-brand-hover">
                Unsaved changes
              </span>
            ) : null}
          </div>
          <span className="text-xs tabular-nums text-text-secondary">
            {defense.submittedGradesCount} of {defense.memberCount} locked
          </span>
        </div>

        <aside
          aria-label="Individual component scoring notice"
          className="flex items-start gap-2.5 border border-border-default border-l-4 border-l-accent bg-bg-active p-3 text-xs text-accent"
        >
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            For all academic cycles, the Individual component (20 marks) belongs exclusively to the Advisor and comes from the approved Advisor Evaluation (CP1–CP6). Final result total is 100 marks (80 Examiner + 20 Advisor).
          </p>
        </aside>

        {gradingError ? <ErrorAlert error={gradingError} /> : null}

        <div className="space-y-3">
          {defense.members.map((member) => {
            const row = gradeRows[member.studentProfileId];
            const isLocked =
              !canGrade ||
              row?.status === "SUBMITTED" ||
              defense.status === "CANCELLED";
            const previewTotal = row ? computePreviewTotal(row) : null;
            const studentName = `${member.firstName} ${member.lastName}`;
            const idPrefix = `grade-${member.studentProfileId}`;

            return (
              <div
                key={member.studentProfileId}
                className="space-y-3 border border-border-default bg-bg-surface p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-2">
                  <div>
                    <span className="text-sm font-semibold text-text-primary">
                      {studentName}
                    </span>
                    <span className="ml-2 text-xs text-text-secondary">
                      {member.studentId ?? member.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold tabular-nums text-text-primary">
                      Total:{" "}
                      {previewTotal !== null
                        ? `${previewTotal} / ${TOTAL_DEFENSE_MARKS}`
                        : "Incomplete"}
                    </span>
                    <DefenseStatusBadge
                      kind="grade"
                      status={row?.status ?? "DRAFT"}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {SCORE_FIELDS.map(({ key, label, max }) => (
                    <div key={key} className="space-y-1">
                      <label
                        htmlFor={`${idPrefix}-${key}`}
                        className="block text-xs font-medium text-text-body"
                      >
                        {label} (max {max})
                      </label>
                      <Input
                        id={`${idPrefix}-${key}`}
                        type="number"
                        min={0}
                        max={max}
                        step="0.5"
                        disabled={isLocked}
                        value={row?.[key] ?? ""}
                        onChange={(e) =>
                          onUpdateRow(member.studentProfileId, {
                            [key]: e.target.value,
                          })
                        }
                        className="h-9 rounded-none border-border-default text-right text-sm tabular-nums"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor={`${idPrefix}-comments`}
                    className="block text-xs font-medium text-text-body"
                  >
                    Examiner Remarks (Optional)
                  </label>
                  <Input
                    id={`${idPrefix}-comments`}
                    type="text"
                    disabled={isLocked}
                    value={row?.comments ?? ""}
                    placeholder="Feedback on defense performance, documentation, or implementation..."
                    onChange={(e) =>
                      onUpdateRow(member.studentProfileId, {
                        comments: e.target.value,
                      })
                    }
                    className="h-9 rounded-none border-border-default text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {canGrade && hasEditableRows && defense.status !== "CANCELLED" ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-border-default pt-3">
            <LoadingButton
              type="button"
              variant="outline"
              disabled={isBusy}
              isLoading={isSavingDraft}
              loadingText="Saving draft..."
              onClick={onSaveDraft}
              className="rounded-none border-border-default text-text-primary hover:bg-bg-hover"
            >
              Save Draft Scores
            </LoadingButton>
            <LoadingButton
              type="button"
              disabled={isBusy}
              isLoading={isSubmittingGrades}
              loadingText="Submitting..."
              onClick={onRequestSubmit}
              className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
            >
              Submit Examiner Grades
            </LoadingButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}
