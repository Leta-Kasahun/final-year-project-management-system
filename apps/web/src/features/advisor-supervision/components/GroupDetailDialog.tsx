"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, FormSkeleton, SideDrawer } from "@/shared/components";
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
    <h4 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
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
    <SideDrawer
      open={Boolean(groupId)}
      onClose={onClose}
      size="lg"
      title={detail?.group.name ?? "Project Group"}
      subtitle={
        detail
          ? `${detail.group.academicCycle.name} · ${detail.group.members.length} active members`
          : undefined
      }
      badge={detail?.group.requiresAttention ? <AttentionBadge /> : null}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {detail && isAdvisor ? (
            <Button
              type="button"
              onClick={() => onCreateReport(detail.group.id)}
              className="h-9 cursor-pointer rounded-none bg-[#48B5E8] px-4 text-xs font-medium text-white hover:bg-[#279FD8]"
            >
              <Plus className="size-3.5" />
              <span>New Weekly Report</span>
            </Button>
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
      {groupQuery.isLoading ? (
        <FormSkeleton fields={4} />
      ) : groupQuery.error ? (
        <ErrorAlert
          error={groupQuery.error}
          title="Unable to load group supervision details"
        />
      ) : detail ? (
        <div key={detail.group.id} className="divide-y divide-[#E2E8F0]">
          <section className="grid grid-cols-1 gap-4 pb-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                Approved Title
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                {detail.group.approvedTitle?.title ?? "Not approved yet"}
              </p>
              {detail.group.approvedTitle?.fileName ? (
                <p className="mt-0.5 text-xs text-[#64748B]">
                  PDF: {detail.group.approvedTitle.fileName}
                </p>
              ) : null}
            </div>
            <div>
              <p className="text-xs font-medium text-[#64748B]">Proposal</p>
              <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                {detail.group.proposal
                  ? formatLabel(detail.group.proposal.status)
                  : "No proposal submitted"}
              </p>
              {detail.group.proposal ? (
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Version {detail.group.proposal.versionNumber ?? "—"} ·{" "}
                  {formatDisplayDate(detail.group.proposal.submittedAt)}
                </p>
              ) : null}
            </div>
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                Task Progress
              </p>
              <p className="mt-0.5 text-sm text-[#334155]">
                {detail.group.taskProgress.completed}/
                {detail.group.taskProgress.total} completed ·{" "}
                {detail.group.taskProgress.overdue} overdue
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                Group Members
              </p>
              <p className="mt-0.5 text-sm text-[#334155]">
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
          </section>

          <section className="space-y-3 py-5">
            <SectionTitle>Weekly Reports</SectionTitle>
            {detail.reports.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No weekly reports have been created for this group.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0]">
                {detail.reports.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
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
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenReport(report.id)}
                      className="h-7 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#3A5578] hover:bg-[#EAF0F6]"
                    >
                      View
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3 py-5">
            <SectionTitle>Group Tasks</SectionTitle>
            {detail.tasks.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No tasks have been planned for this group.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0]">
                {detail.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">
                        {task.title}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Week {task.reportingWeek} · Due{" "}
                        {formatDisplayDate(task.deadline)}
                        {task.latestPercentage !== null
                          ? ` · ${task.latestPercentage}% reported`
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

          <section className="space-y-3 py-5">
            <SectionTitle>Evaluation History</SectionTitle>
            {detail.evaluations.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No student evaluations have been recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0]">
                {detail.evaluations.map((evaluation) => (
                  <div key={evaluation.id} className="space-y-1 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[#0F172A]">
                        {evaluation.student.firstName}{" "}
                        {evaluation.student.lastName}
                      </p>
                      <span className="text-xs text-[#64748B]">
                        Week {evaluation.report.reportingWeek}
                        {evaluation.rating !== null
                          ? ` · ${ratingScale?.label ?? "Rating"}: ${evaluation.rating}`
                          : ""}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-[#334155]">
                      {evaluation.feedback}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3 pt-5">
            <SectionTitle>Supervision Notes</SectionTitle>
            {isAdvisor ? (
              <FeedbackComposer
                groupId={detail.group.id}
                members={detail.group.members}
              />
            ) : null}
            {detail.feedback.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                No supervision notes have been recorded.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0]">
                {detail.feedback.map((feedback) => (
                  <div key={feedback.id} className="space-y-1 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <FeedbackTypeBadge type={feedback.type} />
                      <span className="text-xs text-[#64748B]">
                        {feedback.student
                          ? `${feedback.student.firstName} ${feedback.student.lastName}`
                          : "Whole group"}{" "}
                        · {formatDisplayDate(feedback.createdAt)}
                        {feedback.reportingWeek
                          ? ` · Week ${feedback.reportingWeek}`
                          : ""}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-[#334155]">
                      {feedback.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </SideDrawer>
  );
}
