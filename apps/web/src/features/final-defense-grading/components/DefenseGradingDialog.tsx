"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ROUTES } from "@/constants";
import { cn } from "@/lib";
import {
  ConfirmActionDialog,
  DashboardSkeleton,
  ErrorAlert,
} from "@/shared/components";
import type {
  DefenseDetailItem,
  ExaminerOption,
  UpdateDefensePayload,
} from "../types";
import type { StudentGradeFormRow } from "../utils";
import { DefenseGradingSheet } from "./DefenseGradingSheet";
import { DefenseHistoryList } from "./DefenseHistoryList";
import { DefenseMaterialsPanel } from "./DefenseMaterialsPanel";
import { DefenseScheduleSection } from "./DefenseScheduleSection";

type DefenseTab = "overview" | "materials" | "grades" | "history";

interface DefenseGradingDialogProps {
  open: boolean;
  isLoading: boolean;
  error: unknown;
  defense?: DefenseDetailItem | undefined;
  examiners: readonly ExaminerOption[];
  gradeRows: Record<string, StudentGradeFormRow>;
  hasUnsavedChanges?: boolean;
  gradingError: string | null;
  canGrade: boolean;
  isUpdating: boolean;
  isSavingDraft: boolean;
  isSubmittingGrades: boolean;
  onClose: () => void;
  onUpdateDefense: (
    defenseId: string,
    payload: UpdateDefensePayload,
  ) => Promise<void>;
  onUpdateRow: (studentId: string, patch: Partial<StudentGradeFormRow>) => void;
  onApplyGroupMarks: (marks: {
    documentationMark: string;
    implementationMark: string;
    proposalMark: string;
  }) => void;
  onSaveDraft: () => void;
  onSubmitGrades: () => void;
}

export function DefenseGradingDialog({
  open,
  isLoading,
  error,
  defense,
  examiners,
  gradeRows,
  hasUnsavedChanges = false,
  gradingError,
  canGrade,
  isUpdating,
  isSavingDraft,
  isSubmittingGrades,
  onClose,
  onUpdateDefense,
  onUpdateRow,
  onApplyGroupMarks,
  onSaveDraft,
  onSubmitGrades,
}: DefenseGradingDialogProps) {
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DefenseTab>("overview");

  const tabs: readonly { id: DefenseTab; label: string }[] = [
    { id: "overview", label: "Overview & Schedule" },
    { id: "materials", label: "Deliverables & Team" },
    {
      id: "grades",
      label: canGrade
        ? "Grading Sheet"
        : `Grades (${defense?.submittedGradesCount ?? 0}/${defense?.memberCount ?? 0})`,
    },
    {
      id: "history",
      label: `History (${defense?.history.length ?? 0})`,
    },
  ];

  const handleRequestClose = () => {
    if (hasUnsavedChanges && canGrade) {
      setConfirmDiscardOpen(true);
      return;
    }
    setActiveTab("overview");
    onClose();
  };

  const handleConfirmDiscard = () => {
    setConfirmDiscardOpen(false);
    setActiveTab("overview");
    onClose();
  };

  const handleConfirmSubmit = () => {
    setConfirmSubmitOpen(false);
    onSubmitGrades();
  };

  const allSubmitted = Boolean(
    defense &&
      defense.memberCount > 0 &&
      defense.submittedGradesCount >= defense.memberCount,
  );
  const resultsHref = canGrade
    ? ROUTES.RESULTS.EXAMINER
    : ROUTES.RESULTS.DEPARTMENT_HEAD;

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) handleRequestClose();
        }}
      >
        <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] overflow-y-auto rounded-none border-border-default bg-bg-surface p-6 sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-text-primary">
              {defense
                ? canGrade
                  ? `${defense.groupName} — Final Defense & Grading`
                  : `${defense.groupName} — Defense Inspection`
                : "Final Defense Record"}
            </DialogTitle>
            <DialogDescription className="text-sm text-text-secondary">
              {canGrade
                ? "Review project deliverables and enter marks using the 30/30/20 grading structure (80 total)."
                : "Monitor schedule, deliverables, examiner grading progress, and audit history for this defense session."}
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <DashboardSkeleton />
          ) : error ? (
            <ErrorAlert error={error} title="Unable to load defense details" />
          ) : defense ? (
            <div className="space-y-4">
              {defense.status === "COMPLETED" || allSubmitted ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-border-default bg-bg-active/60 px-4 py-2.5 text-sm">
                  <span className="text-text-primary">
                    {allSubmitted
                      ? "All examiner marks are submitted and locked."
                      : "This defense session is marked completed."}
                  </span>
                  <Link
                    href={resultsHref}
                    className="inline-flex items-center gap-1.5 font-medium text-brand-hover hover:underline"
                  >
                    <span>
                      {canGrade
                        ? "View Final Results"
                        : "Finalize & Publish Results"}
                    </span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}

              <div
                role="tablist"
                aria-label="Defense details sections"
                className="flex flex-wrap border-b border-border-default"
              >
                {tabs.map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "cursor-pointer border-b-2 px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                        selected
                          ? "border-brand-primary bg-bg-active/60 text-brand-hover"
                          : "border-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary",
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === "overview" ? (
                <div className="space-y-4">
                  <DefenseScheduleSection
                    key={`schedule-${defense.id}`}
                    defense={defense}
                    examiners={examiners}
                    isUpdating={isUpdating}
                    onUpdateDefense={onUpdateDefense}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="border border-border-default bg-bg-surface p-3">
                      <span className="block text-xs text-text-secondary">
                        Approved Project
                      </span>
                      <p className="mt-1 text-sm font-medium text-text-primary">
                        {defense.materials.approvedTitle?.title ?? "Not linked"}
                      </p>
                    </div>
                    <div className="border border-border-default bg-bg-surface p-3">
                      <span className="block text-xs text-text-secondary">
                        Grading Progress
                      </span>
                      <p className="mt-1 text-sm font-semibold tabular-nums text-text-primary">
                        {defense.submittedGradesCount} / {defense.memberCount}{" "}
                        submitted
                      </p>
                    </div>
                    <div className="border border-border-default bg-bg-surface p-3">
                      <span className="block text-xs text-text-secondary">
                        Advisor
                      </span>
                      <p className="mt-1 text-sm font-medium text-text-primary">
                        {defense.advisor
                          ? `${defense.advisor.firstName} ${defense.advisor.lastName}`
                          : "Unassigned"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {activeTab === "materials" ? (
                <DefenseMaterialsPanel defense={defense} />
              ) : null}

              {activeTab === "grades" ? (
                <DefenseGradingSheet
                  key={`sheet-${defense.id}`}
                  defense={defense}
                  gradeRows={gradeRows}
                  gradingError={gradingError}
                  canGrade={canGrade}
                  hasUnsavedChanges={hasUnsavedChanges}
                  isSavingDraft={isSavingDraft}
                  isSubmittingGrades={isSubmittingGrades}
                  onUpdateRow={onUpdateRow}
                  onApplyGroupMarks={onApplyGroupMarks}
                  onSaveDraft={onSaveDraft}
                  onRequestSubmit={() => setConfirmSubmitOpen(true)}
                />
              ) : null}

              {activeTab === "history" ? (
                <DefenseHistoryList history={defense.history} />
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={confirmSubmitOpen && Boolean(defense)}
        onOpenChange={(next) => {
          if (!isSubmittingGrades) setConfirmSubmitOpen(next);
        }}
        title="Confirm Grade Submission"
        description={`Submitting examiner grades for ${defense?.groupName ?? "this group"} will permanently lock these marks for final result calculation.`}
        confirmLabel="Confirm Submit"
        loadingText="Submitting…"
        isLoading={isSubmittingGrades}
        onConfirm={handleConfirmSubmit}
      />

      <ConfirmActionDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard Unsaved Marks?"
        description="You have unsaved changes on the grading sheet. Closing now will discard them."
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
        destructive
        onConfirm={handleConfirmDiscard}
      />
    </>
  );
}
