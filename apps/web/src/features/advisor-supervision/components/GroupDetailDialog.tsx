"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorAlert } from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useGroupSupervision } from "../hooks";
import type { WeeklyRatingScale } from "../types";
import { FeedbackComposer } from "./FeedbackComposer";
import {
  AttentionBadge,
  FeedbackTypeBadge,
  ProgressBadge,
  ReportStatusBadge,
  SupervisionTaskStatusBadge,
  formatLabel,
} from "./SupervisionBadges";

interface GroupDetailDialogProps {
  groupId: string | null;
  onClose: () => void;
  isAdvisor: boolean;
  ratingScale?: WeeklyRatingScale;
  onOpenReport: (reportId: string) => void;
  onCreateReport: (groupId: string) => void;
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h4 className="border-b border-[#E2E8F0] pb-2 text-sm font-semibold uppercase tracking-wide text-[#475569]">
      {children}
    </h4>
  );
}

export function GroupDetailDialog({
  groupId,
  onClose,
  isAdvisor,
  ratingScale,
  onOpenReport,
  onCreateReport,
}: GroupDetailDialogProps) {
  const groupQuery = useGroupSupervision(groupId);
  const detail = groupQuery.data?.data;

  return (
    <Dialog
      open={Boolean(groupId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto rounded-none border-[#E2E8F0] bg-white">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div>
              <DialogTitle className="text-lg font-semibold text-[#0F172A]">
                {detail?.group.name ?? "Project Group"}
              </DialogTitle>
              {detail ? (
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {detail.group.academicCycle.name} •{" "}
                  {detail.group.members.length} active members
                </p>
              ) : null}
            </div>
            {detail && isAdvisor ? (
              <button
                type="button"
                onClick={() => onCreateReport(detail.group.id)}
                className="h-9 border border-[#48B5E8] bg-[#EAF7FE] px-3 text-xs font-medium text-[#279FD8] hover:bg-[#D9F0FC]"
              >
                New Weekly Report
              </button>
            ) : null}
          </div>
        </DialogHeader>

        {groupQuery.isLoading ? (
          <p className="py-6 text-sm text-[#64748B]">Loading group details...</p>
        ) : groupQuery.error ? (
          <ErrorAlert
            error={groupQuery.error}
            title="Unable to load group supervision details"
          />
        ) : detail ? (
          <div className="space-y-5">
            {detail.group.requiresAttention ? <AttentionBadge /> : null}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="border border-[#E2E8F0] p-3">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Approved Title
                </p>
                <p className="mt-1 text-sm font-medium text-[#0F172A]">
                  {detail.group.approvedTitle?.title ?? "Not approved yet"}
                </p>
                {detail.group.approvedTitle?.fileName ? (
                  <p className="mt-1 text-xs text-[#64748B]">
                    PDF: {detail.group.approvedTitle.fileName}
                  </p>
                ) : null}
              </div>
              <div className="border border-[#E2E8F0] p-3">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Proposal
                </p>
                <p className="mt-1 text-sm font-medium text-[#0F172A]">
                  {detail.group.proposal
                    ? formatLabel(detail.group.proposal.status)
                    : "No proposal submitted"}
                </p>
                {detail.group.proposal ? (
                  <p className="mt-1 text-xs text-[#64748B]">
                    Version {detail.group.proposal.versionNumber ?? "—"} •{" "}
                    {formatDisplayDate(detail.group.proposal.submittedAt)}
                  </p>
                ) : null}
              </div>
              <div className="border border-[#E2E8F0] p-3">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Task Progress
                </p>
                <p className="mt-1 text-sm text-[#334155]">
                  {detail.group.taskProgress.completed}/
                  {detail.group.taskProgress.total} completed •{" "}
                  {detail.group.taskProgress.overdue} overdue
                </p>
              </div>
              <div className="border border-[#E2E8F0] p-3">
                <p className="text-xs font-semibold uppercase text-[#64748B]">
                  Group Members
                </p>
                <p className="mt-1 text-sm text-[#334155]">
                  {detail.group.members
                    .map(
                      (member) =>
                        `${member.firstName} ${member.lastName}${
                          member.isLeader ? " (Leader)" : ""
                        }`,
                    )
                    .join(", ") || "No active members"}
                </p>
              </div>
            </div>

            <section className="space-y-2">
              <SectionTitle>Weekly Reports</SectionTitle>
              {detail.reports.length === 0 ? (
                <p className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#64748B]">
                  No weekly reports have been created for this group.
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.reports.map((report) => (
                    <div
                      key={report.id}
                      className="flex flex-wrap items-center justify-between gap-2 border border-[#E2E8F0] p-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[#0F172A]">
                          Week {report.reportingWeek}
                        </span>
                        <ReportStatusBadge status={report.status} />
                        <ProgressBadge progress={report.overallProgress} />
                        <span className="text-xs text-[#64748B]">
                          {report.evaluatedStudents}/{report.totalStudents}{" "}
                          students evaluated
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenReport(report.id)}
                        className="border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#3A5578] hover:bg-[#EAF0F6]"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2">
              <SectionTitle>Group Tasks</SectionTitle>
              {detail.tasks.length === 0 ? (
                <p className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#64748B]">
                  No tasks have been planned for this group.
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-2 border border-[#E2E8F0] p-2"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#0F172A]">
                          {task.title}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Week {task.reportingWeek} • Due{" "}
                          {formatDisplayDate(task.deadline)}
                          {task.latestPercentage !== null
                            ? ` • ${task.latestPercentage}% reported`
                            : ""}
                        </p>
                      </div>
                      <SupervisionTaskStatusBadge
                        status={task.status}
                        isOverdue={task.isOverdue}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2">
              <SectionTitle>Evaluation History</SectionTitle>
              {detail.evaluations.length === 0 ? (
                <p className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#64748B]">
                  No student evaluations have been recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.evaluations.map((evaluation) => (
                    <div
                      key={evaluation.id}
                      className="border border-[#E2E8F0] p-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[#0F172A]">
                          {evaluation.student.firstName}{" "}
                          {evaluation.student.lastName}
                        </p>
                        <span className="text-xs text-[#64748B]">
                          Week {evaluation.report.reportingWeek}
                          {evaluation.rating !== null
                            ? ` • ${ratingScale?.label ?? "Rating"}: ${evaluation.rating}`
                            : ""}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-[#334155]">
                        {evaluation.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-2">
              <SectionTitle>Supervision Notes</SectionTitle>
              {isAdvisor ? (
                <FeedbackComposer
                  groupId={detail.group.id}
                  members={detail.group.members}
                />
              ) : null}
              {detail.feedback.length === 0 ? (
                <p className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#64748B]">
                  No supervision notes have been recorded.
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.feedback.map((feedback) => (
                    <div
                      key={feedback.id}
                      className="border border-[#E2E8F0] p-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <FeedbackTypeBadge type={feedback.type} />
                        <span className="text-xs text-[#64748B]">
                          {feedback.student
                            ? `${feedback.student.firstName} ${feedback.student.lastName}`
                            : "Whole group"}{" "}
                          • {formatDisplayDate(feedback.createdAt)}
                          {feedback.reportingWeek
                            ? ` • Week ${feedback.reportingWeek}`
                            : ""}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-[#334155]">
                        {feedback.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
