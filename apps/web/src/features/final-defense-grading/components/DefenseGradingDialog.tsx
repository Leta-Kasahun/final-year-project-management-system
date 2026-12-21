"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants";
import { cn } from "@/lib";
import {
  ConfirmActionDialog,
  ErrorAlert,
  FormSkeleton,
  SideDrawer,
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
import { DefenseStatusBadge } from "./DefenseStatusBadge";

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

  const headerTabs =
    defense && !isLoading && !error ? (
      <div
        role="tablist"
        aria-label="Defense details sections"
        className="flex flex-wrap gap-1.5"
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
                "cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                selected
                  ? "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
                  : "border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F0F9FF] hover:text-[#0F172A]",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    ) : null;

  return (
    <>
      <SideDrawer
        open={open}
        onClose={handleRequestClose}
        size="xl"
        title={
          defense
            ? canGrade
              ? `${defense.groupName} — Final Defense & Grading`
              : `${defense.groupName} — Defense Inspection`
            : "Final Defense Record"
        }
        subtitle={
          canGrade
            ? "Review project deliverables and enter marks using the 30/30/20 grading structure (80 total)."
            : "Monitor schedule, deliverables, examiner grading progress, and audit history for this defense session."
        }
        badge={
          defense ? (
            <DefenseStatusBadge kind="defense" status={defense.status} />
          ) : null
        }
        headerExtra={headerTabs}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            {defense && (defense.status === "COMPLETED" || allSubmitted) ? (
              <Link
                href={resultsHref}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#279FD8] hover:underline"
              >
                <span>
                  {canGrade
                    ? "View Final Results"
                    : "Finalize & Publish Results"}
                </span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <span />
            )}
            <Button
              type="button"
              variant="outline"
              onClick={handleRequestClose}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {isLoading ? (
          <FormSkeleton fields={4} />
        ) : error ? (
          <ErrorAlert error={error} title="Unable to load defense details" />
        ) : defense ? (
          <div key={defense.id} className="space-y-4">
            {defense.status === "COMPLETED" || allSubmitted ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#E2E8F0] bg-[#EAF7FE] px-4 py-2.5 text-sm">
                <span className="text-[#0F172A]">
                  {allSubmitted
                    ? "All examiner marks are submitted and locked."
                    : "This defense session is marked completed."}
                </span>
                <Link
                  href={resultsHref}
                  className="inline-flex items-center gap-1.5 font-medium text-[#279FD8] hover:underline"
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

            {activeTab === "overview" ? (
              <div className="space-y-4">
                <DefenseScheduleSection
                  key={`schedule-${defense.id}`}
                  defense={defense}
                  examiners={examiners}
                  isUpdating={isUpdating}
                  onUpdateDefense={onUpdateDefense}
                />
                <div className="grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3">
                  <div>
                    <span className="block text-xs text-[#64748B]">
                      Approved Project
                    </span>
                    <p className="mt-1 text-sm font-medium text-[#0F172A]">
                      {defense.materials.approvedTitle?.title ?? "Not linked"}
                    </p>
                  </div>
                  <div>
                    <span className="block text-xs text-[#64748B]">
                      Grading Progress
                    </span>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-[#0F172A]">
                      {defense.submittedGradesCount} / {defense.memberCount}{" "}
                      submitted
                    </p>
                  </div>
                  <div>
                    <span className="block text-xs text-[#64748B]">Advisor</span>
                    <p className="mt-1 text-sm font-medium text-[#0F172A]">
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
      </SideDrawer>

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
