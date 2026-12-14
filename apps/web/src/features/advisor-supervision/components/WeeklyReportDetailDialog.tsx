"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorAlert, LoadingButton } from "@/shared/components";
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
import { EvaluationEditor } from "./EvaluationEditor";
import {
  ProgressBadge,
  ReportStatusBadge,
} from "./SupervisionBadges";
import { WeeklyReportForm } from "./WeeklyReportForm";

interface WeeklyReportDetailDialogProps {
  reportId: string | null;
  onClose: () => void;
  isAdvisor: boolean;
  isDepartmentHead: boolean;
  members?: SupervisionGroupMember[];
  ratingScale?: WeeklyRatingScale;
}

function NarrativeBlock({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="border border-[#E2E8F0] bg-[#F8FAFC] p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
        {label}
      </p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-[#334155]">
        {value?.trim() ? value : "Not provided"}
      </p>
    </div>
  );
}

function ReportSummary({ report }: { report: WeeklyReportDetail }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] pb-3">
      <ReportStatusBadge status={report.status} />
      <ProgressBadge progress={report.overallProgress} />
      <span className="text-xs text-[#64748B]">
        Week {report.reportingWeek} • {report.groupName} • {report.advisorName}
      </span>
      {report.periodStart ? (
        <span className="text-xs text-[#64748B]">
          Period: {formatDisplayDate(report.periodStart)} –{" "}
          {report.periodEnd ? formatDisplayDate(report.periodEnd) : "open"}
        </span>
      ) : null}
      {report.submittedAt ? (
        <span className="text-xs text-[#64748B]">
          Submitted {formatDisplayDate(report.submittedAt)}
        </span>
      ) : null}
      {report.reviewedAt ? (
        <span className="text-xs text-[#64748B]">
          Reviewed {formatDisplayDate(report.reviewedAt)}
          {report.reviewedBy
            ? ` by ${report.reviewedBy.firstName} ${report.reviewedBy.lastName}`
            : ""}
        </span>
      ) : null}
    </div>
  );
}

export function WeeklyReportDetailDialog({
  reportId,
  onClose,
  isAdvisor,
  isDepartmentHead,
  members,
  ratingScale,
}: WeeklyReportDetailDialogProps) {
  const reportQuery = useWeeklyReport(reportId);
  const report = reportQuery.data?.data?.report;
  const fallbackGroup = useGroupSupervision(
    !members && report && isAdvisor ? report.groupId : null,
  );
  const activeMembers =
    members ?? fallbackGroup.data?.data?.group.members ?? [];

  const [editOpen, setEditOpen] = useState(false);
  const [reviewComments, setReviewComments] = useState("");

  const submitMutation = useSubmitReport();
  const reviewMutation = useReviewReport();

  const handleSubmit = async () => {
    if (!report) return;
    try {
      await submitMutation.mutateAsync(report.id);
    } catch {
      // The mutation hook reports the error through a toast.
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
      // The mutation hook reports the error through a toast.
    }
  };

  return (
    <>
      <Dialog
        open={Boolean(reportId)}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto rounded-none border-[#E2E8F0] bg-white">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle className="text-lg font-semibold text-[#0F172A]">
                {report
                  ? `Week ${report.reportingWeek} — ${report.groupName}`
                  : "Weekly Report"}
              </DialogTitle>
              {report && isAdvisor && report.status === "DRAFT" ? (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-1.5 border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#3A5578] hover:bg-[#EAF0F6]"
                >
                  <Pencil className="size-3.5" />
                  Edit Report
                </button>
              ) : null}
            </div>
          </DialogHeader>

          {reportQuery.isLoading ? (
            <p className="py-6 text-sm text-[#64748B]">
              Loading weekly report...
            </p>
          ) : reportQuery.error ? (
            <ErrorAlert
              error={reportQuery.error}
              title="Unable to load weekly report"
            />
          ) : report ? (
            <div className="space-y-4">
              <ReportSummary report={report} />

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <NarrativeBlock
                  label="Group Accomplishments"
                  value={report.accomplishments}
                />
                <NarrativeBlock
                  label="Incomplete Work"
                  value={report.incompleteWork}
                />
                <NarrativeBlock
                  label="Challenges"
                  value={report.challenges}
                />
                <NarrativeBlock
                  label="Recommendations"
                  value={report.recommendations}
                />
              </div>
              <NarrativeBlock
                label="Overall Group Assessment"
                value={report.overallAssessment}
              />

              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  Student Evaluations ({report.evaluations.length}/
                  {report.totalStudents})
                </h4>
                {report.evaluations.length === 0 ? (
                  <p className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#64748B]">
                    No student evaluations have been recorded for this report.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {report.evaluations.map((evaluation) => (
                      <div
                        key={evaluation.id}
                        className="border border-[#E2E8F0] bg-white p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-[#0F172A]">
                            {evaluation.student.firstName}{" "}
                            {evaluation.student.lastName}
                          </p>
                          {evaluation.rating !== null ? (
                            <span className="text-xs font-medium text-[#3A5578]">
                              {ratingScale?.label ?? "Rating"}:{" "}
                              {evaluation.rating}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-[#334155]">
                          {evaluation.feedback}
                        </p>
                        {evaluation.comments ? (
                          <p className="mt-1 text-xs text-[#64748B]">
                            {evaluation.comments}
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {isAdvisor && report.status === "DRAFT" ? (
                <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                  <EvaluationEditor
                    key={report.id}
                    report={report}
                    members={activeMembers}
                    ratingScale={ratingScale}
                  />
                  <div className="flex flex-col items-start justify-between gap-2 border border-[#48B5E8] bg-[#EAF7FE] p-3 sm:flex-row sm:items-center">
                    <p className="text-xs text-[#279FD8]">
                      Submitting locks edits and sends the report to the
                      department head. Every active student must be evaluated.
                    </p>
                    <LoadingButton
                      type="button"
                      isLoading={submitMutation.isPending}
                      onClick={handleSubmit}
                      className="h-9 shrink-0 rounded-none bg-[#48B5E8] px-3 text-xs font-medium text-white hover:bg-[#279FD8]"
                    >
                      Submit for Review
                    </LoadingButton>
                  </div>
                </div>
              ) : null}

              {report.reviewComments ? (
                <NarrativeBlock
                  label="Department Head Review"
                  value={report.reviewComments}
                />
              ) : null}

              {isDepartmentHead && report.status === "SUBMITTED" ? (
                <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
                  <label className="space-y-1 text-sm font-medium text-[#0F172A]">
                    <span>Review Comments</span>
                    <textarea
                      rows={3}
                      value={reviewComments}
                      onChange={(e) => setReviewComments(e.target.value)}
                      placeholder="Optional comments for the advisor"
                      className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
                    />
                  </label>
                  {reviewMutation.error ? (
                    <ErrorAlert
                      error={reviewMutation.error}
                      title="Review could not be saved"
                    />
                  ) : null}
                  <div className="flex justify-end">
                    <LoadingButton
                      type="button"
                      isLoading={reviewMutation.isPending}
                      onClick={handleReview}
                      className="h-9 rounded-none bg-[#48B5E8] px-3 text-xs font-medium text-white hover:bg-[#279FD8]"
                    >
                      Mark as Reviewed
                    </LoadingButton>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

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
