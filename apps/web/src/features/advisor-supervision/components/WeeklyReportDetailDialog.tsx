"use client";

import { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { CheckCircle2, Pencil, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import {
  useGroupSupervision,
  useReviewReport,
  useSubmitReport,
  useWeeklyReport,
} from "../hooks";
import type {
  SupervisionGroupMember,
  WeeklyRatingScale,
  WeeklyReportDetail,
} from "../types";
import { getMissingReportSubmissionItems } from "../utils/report-form.util";
import { EvaluationEditor } from "./EvaluationEditor";
import { ProgressBadge, ReportStatusBadge } from "./SupervisionBadges";
import { WeeklyReportForm } from "./WeeklyReportForm";

interface WeeklyReportDetailDialogProps {
  reportId: string | null;
  onClose: () => void;
  isAdvisor: boolean;
  isDepartmentHead: boolean;
  members?: SupervisionGroupMember[];
  ratingScale?: WeeklyRatingScale;
  initialTab?: "overview" | "evaluations";
}

function NarrativeBlock({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="border border-border-default bg-bg-main/60 p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
        {label}
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-text-body">
        {value?.trim() ? value : "Not provided"}
      </p>
    </div>
  );
}

function DrawerContentInner({
  reportId,
  onClose,
  isAdvisor,
  isDepartmentHead,
  members,
  ratingScale,
  initialTab = "overview",
}: Omit<WeeklyReportDetailDialogProps, "reportId"> & { reportId: string }) {
  const [activeTab, setActiveTab] = useState<"overview" | "evaluations">(
    initialTab,
  );
  const [editOpen, setEditOpen] = useState(false);
  const [reviewComments, setReviewComments] = useState("");

  const reportQuery = useWeeklyReport(reportId);
  const report: WeeklyReportDetail | undefined =
    reportQuery.data?.data?.report;

  const fallbackGroup = useGroupSupervision(
    !members && report && isAdvisor ? report.groupId : null,
  );
  const isLoadingMembers = !members && fallbackGroup.isLoading;
  const activeMembers =
    members ?? fallbackGroup.data?.data?.group.members ?? [];

  const missingItems =
    report && !isLoadingMembers
      ? getMissingReportSubmissionItems(
          report,
          activeMembers.map((m) => m.studentId),
          ratingScale,
        )
      : [];

  const submitMutation = useSubmitReport();
  const reviewMutation = useReviewReport();

  const handleSubmit = async () => {
    if (!report) return;
    try {
      await submitMutation.mutateAsync(report.id);
    } catch {
      // Mutation hook notifies on failure and renders ErrorAlert below.
    }
  };

  const handleReview = async () => {
    if (!report) return;
    try {
      await reviewMutation.mutateAsync({
        reportId: report.id,
        reviewComments: reviewComments.trim(),
      });
    } catch {
      // Mutation hook notifies on failure and renders ErrorAlert below.
    }
  };

  return (
    <>
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-3xl flex-col border-l border-border-default bg-bg-surface text-sm text-text-primary shadow-xl outline-none duration-150 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
      >
        {/* Fixed Header */}
        <div className="border-b border-border-default px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <DialogTitle className="text-lg font-semibold text-text-primary">
                {report
                  ? `Week ${report.reportingWeek} — ${report.groupName}`
                  : "Weekly Report"}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-text-secondary">
                {report ? (
                  <>
                    {report.academicCycle.name} · Advisor: {report.advisorName}
                    {report.periodStart
                      ? ` · Period ${formatDisplayDate(report.periodStart)} – ${
                          report.periodEnd
                            ? formatDisplayDate(report.periodEnd)
                            : "Open"
                        }`
                      : ""}
                  </>
                ) : (
                  "Loading report details..."
                )}
              </DialogDescription>
              {report ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <ReportStatusBadge status={report.status} />
                  <ProgressBadge progress={report.overallProgress} />
                  <span className="text-xs text-text-secondary">
                    {report.evaluatedStudents}/{report.totalStudents} students
                    evaluated
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {report && isAdvisor && report.status === "DRAFT" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditOpen(true)}
                  className="h-8 rounded-none border-border-default bg-bg-surface px-2.5 text-xs font-medium text-text-primary hover:bg-bg-hover"
                >
                  <Pencil className="size-3.5" />
                  Edit Narrative
                </Button>
              ) : null}
              <button
                type="button"
                aria-label="Close weekly report drawer"
                onClick={onClose}
                className="flex size-8 items-center justify-center border border-border-default bg-bg-surface text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {report ? (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`flex items-center justify-center gap-2 border px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === "overview"
                    ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                    : "border-border-default bg-bg-main text-text-secondary hover:bg-bg-hover"
                }`}
              >
                <CheckCircle2 className="size-3.5" />
                Group Narrative & Review
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("evaluations")}
                className={`flex items-center justify-center gap-2 border px-3 py-2 text-xs font-medium transition-colors ${
                  activeTab === "evaluations"
                    ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                    : "border-border-default bg-bg-main text-text-secondary hover:bg-bg-hover"
                }`}
              >
                <Users className="size-3.5" />
                Student Evaluations ({report.evaluations.length}/
                {report.totalStudents})
              </button>
            </div>
          ) : null}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {reportQuery.isLoading ? (
            <p className="py-8 text-center text-sm text-text-secondary">
              Loading weekly report...
            </p>
          ) : reportQuery.error ? (
            <ErrorAlert
              error={reportQuery.error}
              title="Unable to load weekly report"
            />
          ) : report ? (
            activeTab === "overview" ? (
              <div className="space-y-4">
                {(report.submittedAt || report.reviewedAt) && (
                  <div className="flex flex-wrap gap-4 border border-border-default bg-bg-main/50 px-3.5 py-2 text-xs text-text-secondary">
                    {report.submittedAt ? (
                      <span>
                        Submitted {formatDisplayDate(report.submittedAt)}
                      </span>
                    ) : null}
                    {report.reviewedAt ? (
                      <span>
                        Reviewed {formatDisplayDate(report.reviewedAt)}
                        {report.reviewedBy
                          ? ` by ${report.reviewedBy.firstName} ${report.reviewedBy.lastName}`
                          : ""}
                      </span>
                    ) : null}
                  </div>
                )}

                {isAdvisor && report.status === "DRAFT" && missingItems.length > 0 ? (
                  <div className="border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#DC2626]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        Before submitting to the Department Head:
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("evaluations")}
                        className="font-semibold underline hover:no-underline"
                      >
                        Go to Student Evaluations →
                      </button>
                    </div>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                      {missingItems.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <NarrativeBlock
                    label="Group Accomplishments"
                    value={report.accomplishments}
                  />
                  <NarrativeBlock
                    label="Incomplete Work"
                    value={report.incompleteWork}
                  />
                  <NarrativeBlock label="Challenges" value={report.challenges} />
                  <NarrativeBlock
                    label="Advisor Recommendations"
                    value={report.recommendations}
                  />
                </div>
                <NarrativeBlock
                  label="Overall Group Assessment"
                  value={report.overallAssessment}
                />

                {report.reviewComments ? (
                  <NarrativeBlock
                    label="Department Head Review Comments"
                    value={report.reviewComments}
                  />
                ) : null}

                {submitMutation.error ? (
                  <ErrorAlert
                    error={submitMutation.error}
                    title="Weekly report cannot be submitted yet"
                  />
                ) : null}

                {isDepartmentHead && report.status === "SUBMITTED" ? (
                  <div className="space-y-3 border-t border-border-default pt-4">
                    <FormField
                      label="Department Head Review Comments"
                      htmlFor="dept-review-comments"
                      hint="Optional note returned with the reviewed report."
                    >
                      <textarea
                        id="dept-review-comments"
                        rows={3}
                        value={reviewComments}
                        onChange={(e) => setReviewComments(e.target.value)}
                        placeholder="Add feedback or follow-up directions for the advisor..."
                        className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
                      />
                    </FormField>
                    {reviewMutation.error ? (
                      <ErrorAlert
                        error={reviewMutation.error}
                        title="Review could not be saved"
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-4">
                {isAdvisor && report.status === "DRAFT" ? (
                  <EvaluationEditor
                    key={report.id}
                    report={report}
                    members={activeMembers}
                    ratingScale={ratingScale}
                  />
                ) : report.evaluations.length === 0 ? (
                  <p className="border border-border-default bg-bg-main p-4 text-sm text-text-secondary">
                    No student evaluations have been recorded for this report.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {report.evaluations.map((evaluation) => (
                      <div
                        key={evaluation.id}
                        className="space-y-2 border border-border-default bg-bg-surface p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-2">
                          <p className="text-sm font-semibold text-text-primary">
                            {evaluation.student.firstName}{" "}
                            {evaluation.student.lastName}
                          </p>
                          {evaluation.rating !== null ? (
                            <span className="border border-brand-primary bg-[#EAF7FE] px-2 py-0.5 text-xs font-medium text-[#279FD8]">
                              {ratingScale?.label ?? "Rating"}:{" "}
                              {evaluation.rating}
                            </span>
                          ) : null}
                        </div>
                        <p className="whitespace-pre-wrap text-sm text-text-body">
                          {evaluation.feedback}
                        </p>
                        {evaluation.completedWork ||
                        evaluation.incompleteWork ||
                        evaluation.accomplishments ||
                        evaluation.challenges ||
                        evaluation.comments ? (
                          <div className="grid grid-cols-1 gap-2 border-t border-border-default pt-2 text-xs text-text-secondary md:grid-cols-2">
                            {evaluation.completedWork ? (
                              <p>
                                <span className="font-semibold text-text-primary">
                                  Completed:{" "}
                                </span>
                                {evaluation.completedWork}
                              </p>
                            ) : null}
                            {evaluation.incompleteWork ? (
                              <p>
                                <span className="font-semibold text-text-primary">
                                  Incomplete:{" "}
                                </span>
                                {evaluation.incompleteWork}
                              </p>
                            ) : null}
                            {evaluation.accomplishments ? (
                              <p>
                                <span className="font-semibold text-text-primary">
                                  Accomplishments:{" "}
                                </span>
                                {evaluation.accomplishments}
                              </p>
                            ) : null}
                            {evaluation.challenges ? (
                              <p>
                                <span className="font-semibold text-text-primary">
                                  Challenges:{" "}
                                </span>
                                {evaluation.challenges}
                              </p>
                            ) : null}
                            {evaluation.comments ? (
                              <p className="md:col-span-2">
                                <span className="font-semibold text-text-primary">
                                  Comments:{" "}
                                </span>
                                {evaluation.comments}
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          ) : null}
        </div>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default bg-bg-main/60 px-6 py-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-9 rounded-none border-border-default bg-bg-surface px-4 text-xs font-medium text-text-primary hover:bg-bg-hover"
          >
            Close
          </Button>

          {report && isAdvisor && report.status === "DRAFT" ? (
            <div className="flex flex-wrap items-center gap-2">
              {missingItems.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveTab("evaluations")}
                  className="h-9 rounded-none border-border-default bg-bg-surface px-3 text-xs text-text-secondary hover:bg-bg-hover"
                >
                  {missingItems.length} item
                  {missingItems.length === 1 ? "" : "s"} remaining
                </Button>
              ) : null}
              <LoadingButton
                type="button"
                disabled={
                  submitMutation.isPending ||
                  isLoadingMembers ||
                  missingItems.length > 0
                }
                isLoading={submitMutation.isPending}
                onClick={handleSubmit}
                className="h-9 rounded-none bg-brand-primary px-4 text-xs font-medium text-white hover:bg-brand-hover"
              >
                Submit for Review
              </LoadingButton>
            </div>
          ) : null}

          {report && isDepartmentHead && report.status === "SUBMITTED" ? (
            <LoadingButton
              type="button"
              isLoading={reviewMutation.isPending}
              onClick={handleReview}
              className="h-9 rounded-none bg-brand-primary px-4 text-xs font-medium text-white hover:bg-brand-hover"
            >
              Mark as Reviewed
            </LoadingButton>
          ) : null}
        </div>
      </DialogPrimitive.Popup>

      {report ? (
        <WeeklyReportForm
          key={`${report.id}-${editOpen}`}
          open={editOpen}
          onOpenChange={setEditOpen}
          groups={[]}
          report={report}
        />
      ) : null}
    </>
  );
}

export function WeeklyReportDetailDialog({
  reportId,
  onClose,
  isAdvisor,
  isDepartmentHead,
  members,
  ratingScale,
  initialTab = "overview",
}: WeeklyReportDetailDialogProps) {
  return (
    <Dialog
      open={Boolean(reportId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPortal>
        <DialogOverlay />
        {reportId ? (
          <DrawerContentInner
            key={`${reportId}-${initialTab}`}
            reportId={reportId}
            onClose={onClose}
            isAdvisor={isAdvisor}
            isDepartmentHead={isDepartmentHead}
            members={members}
            ratingScale={ratingScale}
            initialTab={initialTab}
          />
        ) : null}
      </DialogPortal>
    </Dialog>
  );
}
