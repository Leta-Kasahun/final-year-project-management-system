"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ErrorAlert,
  FormSkeleton,
  LoadingButton,
  SideDrawer,
} from "@/shared/components";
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
    <div className="space-y-1">
      <p className="text-xs font-medium text-[#64748B]">{label}</p>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#0F172A]">
        {value?.trim() ? value : "Not provided"}
      </p>
    </div>
  );
}

function ReportSummary({ report }: { report: WeeklyReportDetail }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ProgressBadge progress={report.overallProgress} />
      {report.periodStart ? (
        <span className="text-xs text-[#64748B]">
          Period: {formatDisplayDate(report.periodStart)} –{" "}
          {report.periodEnd ? formatDisplayDate(report.periodEnd) : "open"}
        </span>
      ) : null}
      {report.submittedAt ? (
        <span className="text-xs text-[#64748B]">
          · Submitted {formatDisplayDate(report.submittedAt)}
        </span>
      ) : null}
      {report.reviewedAt ? (
        <span className="text-xs text-[#64748B]">
          · Reviewed {formatDisplayDate(report.reviewedAt)}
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

  const headerActions =
    report && isAdvisor && report.status === "DRAFT" ? (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReportSummary report={report} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setEditOpen(true)}
          className="h-8 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#3A5578] hover:bg-[#EAF0F6]"
        >
          <Pencil className="size-3.5" />
          <span>Edit Report</span>
        </Button>
      </div>
    ) : report ? (
      <ReportSummary report={report} />
    ) : null;

  return (
    <>
      <SideDrawer
        open={Boolean(reportId)}
        onClose={onClose}
        size="lg"
        title={
          report
            ? `Week ${report.reportingWeek} — ${report.groupName}`
            : "Weekly Report"
        }
        subtitle={report ? `Advisor: ${report.advisorName}` : undefined}
        badge={report ? <ReportStatusBadge status={report.status} /> : null}
        headerExtra={headerActions}
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {report && isAdvisor && report.status === "DRAFT" ? (
              <LoadingButton
                type="button"
                isLoading={submitMutation.isPending}
                onClick={handleSubmit}
                className="h-9 rounded-none bg-[#48B5E8] px-4 text-xs font-medium text-white hover:bg-[#279FD8]"
              >
                Submit for Review
              </LoadingButton>
            ) : null}
            {report && isDepartmentHead && report.status === "SUBMITTED" ? (
              <LoadingButton
                type="button"
                isLoading={reviewMutation.isPending}
                onClick={handleReview}
                className="h-9 rounded-none bg-[#48B5E8] px-4 text-xs font-medium text-white hover:bg-[#279FD8]"
              >
                Mark as Reviewed
              </LoadingButton>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {reportQuery.isLoading ? (
          <FormSkeleton fields={4} />
        ) : reportQuery.error ? (
          <ErrorAlert
            error={reportQuery.error}
            title="Unable to load weekly report"
          />
        ) : report ? (
          <div key={report.id} className="divide-y divide-[#E2E8F0]">
            <section className="space-y-4 pb-5">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Weekly Summary
              </h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            </section>

            <section className="space-y-3 py-5">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Student Evaluations ({report.evaluations.length}/
                {report.totalStudents})
              </h4>
              {report.evaluations.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No student evaluations have been recorded for this report.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0]">
                  {report.evaluations.map((evaluation) => (
                    <div key={evaluation.id} className="space-y-1 p-3">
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
                      <p className="whitespace-pre-wrap text-sm text-[#334155]">
                        {evaluation.feedback}
                      </p>
                      {evaluation.comments ? (
                        <p className="text-xs text-[#64748B]">
                          {evaluation.comments}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {isAdvisor && report.status === "DRAFT" ? (
              <section className="space-y-3 py-5">
                <EvaluationEditor
                  key={report.id}
                  report={report}
                  members={activeMembers}
                  ratingScale={ratingScale}
                />
                <div className="border border-[#48B5E8]/40 bg-[#EAF7FE] px-3 py-2.5 text-xs text-[#279FD8]">
                  Submitting locks edits and sends the report to the department
                  head. Every active student must be evaluated before submitting.
                </div>
              </section>
            ) : null}

            {report.reviewComments ? (
              <section className="py-5">
                <NarrativeBlock
                  label="Department Head Review"
                  value={report.reviewComments}
                />
              </section>
            ) : null}

            {isDepartmentHead && report.status === "SUBMITTED" ? (
              <section className="space-y-2 pt-5">
                <label className="block space-y-1 text-sm font-medium text-[#0F172A]">
                  <span>Review Comments</span>
                  <textarea
                    rows={3}
                    value={reviewComments}
                    onChange={(e) => setReviewComments(e.target.value)}
                    placeholder="Optional comments for the advisor"
                    className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
                  />
                </label>
                {reviewMutation.error ? (
                  <ErrorAlert
                    error={reviewMutation.error}
                    title="Review could not be saved"
                  />
                ) : null}
              </section>
            ) : null}
          </div>
        ) : null}
      </SideDrawer>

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
