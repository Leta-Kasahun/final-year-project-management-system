"use client";

import { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { CheckSquare, ClipboardList, FileText, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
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

type GroupTab = "overview" | "reports" | "tasks";

function GroupDrawerInner({
  groupId,
  onClose,
  isAdvisor,
  ratingScale,
  onOpenReport,
  onCreateReport,
}: Omit<GroupDetailDialogProps, "groupId"> & { groupId: string }) {
  const [activeTab, setActiveTab] = useState<GroupTab>("overview");
  const groupQuery = useGroupSupervision(groupId);
  const detail = groupQuery.data?.data;

  return (
    <DialogPrimitive.Popup
      data-slot="dialog-content"
      className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-3xl flex-col border-l border-border-default bg-bg-surface text-sm text-text-primary shadow-xl outline-none duration-150 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
    >
      <div className="border-b border-border-default px-6 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <DialogTitle className="text-lg font-semibold text-text-primary">
              {detail?.group.name ?? "Project Group"}
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-xs text-text-secondary">
              {detail
                ? `${detail.group.academicCycle.name} · ${detail.group.members.length} active members`
                : "Loading group workspace..."}
            </DialogDescription>
            {detail?.group.requiresAttention ? (
              <div className="mt-2">
                <AttentionBadge />
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {detail && isAdvisor ? (
              <Button
                type="button"
                size="sm"
                onClick={() => onCreateReport(detail.group.id)}
                className="h-8 rounded-none bg-brand-primary px-3 text-xs font-medium text-white hover:bg-brand-hover"
              >
                <Plus className="size-3.5" />
                New Weekly Report
              </Button>
            ) : null}
            <button
              type="button"
              aria-label="Close group workspace drawer"
              onClick={onClose}
              className="flex size-8 items-center justify-center border border-border-default bg-bg-surface text-text-secondary hover:bg-bg-hover hover:text-text-primary"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {detail ? (
          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`flex items-center justify-center gap-1.5 border px-2.5 py-2 text-xs font-medium transition-colors ${
                activeTab === "overview"
                  ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                  : "border-border-default bg-bg-main text-text-secondary hover:bg-bg-hover"
              }`}
            >
              <FileText className="size-3.5" />
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reports")}
              className={`flex items-center justify-center gap-1.5 border px-2.5 py-2 text-xs font-medium transition-colors ${
                activeTab === "reports"
                  ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                  : "border-border-default bg-bg-main text-text-secondary hover:bg-bg-hover"
              }`}
            >
              <ClipboardList className="size-3.5" />
              Reports & Notes ({detail.reports.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("tasks")}
              className={`flex items-center justify-center gap-1.5 border px-2.5 py-2 text-xs font-medium transition-colors ${
                activeTab === "tasks"
                  ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                  : "border-border-default bg-bg-main text-text-secondary hover:bg-bg-hover"
              }`}
            >
              <CheckSquare className="size-3.5" />
              Tasks ({detail.tasks.length})
            </button>
          </div>
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {groupQuery.isLoading ? (
          <p className="py-8 text-center text-sm text-text-secondary">
            Loading group details...
          </p>
        ) : groupQuery.error ? (
          <ErrorAlert
            error={groupQuery.error}
            title="Unable to load group supervision details"
          />
        ) : detail ? (
          activeTab === "overview" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="border border-border-default bg-bg-main/50 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                    Approved Title
                  </p>
                  <p className="mt-1 text-sm font-medium text-text-primary">
                    {detail.group.approvedTitle?.title ?? "Not approved yet"}
                  </p>
                  {detail.group.approvedTitle?.fileName ? (
                    <p className="mt-1 text-xs text-text-secondary">
                      Attachment: {detail.group.approvedTitle.fileName}
                    </p>
                  ) : null}
                </div>

                <div className="border border-border-default bg-bg-main/50 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                    Proposal Status
                  </p>
                  <p className="mt-1 text-sm font-medium text-text-primary">
                    {detail.group.proposal
                      ? formatLabel(detail.group.proposal.status)
                      : "No proposal submitted"}
                  </p>
                  {detail.group.proposal ? (
                    <p className="mt-1 text-xs text-text-secondary">
                      Version {detail.group.proposal.versionNumber ?? "—"} ·{" "}
                      {formatDisplayDate(detail.group.proposal.submittedAt)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="border border-border-default bg-bg-main/50 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                  Task Progress Snapshot
                </p>
                <div className="mt-2 flex flex-wrap gap-4 text-sm text-text-body">
                  <span>
                    <strong className="text-text-primary">
                      {detail.group.taskProgress.completed}/
                      {detail.group.taskProgress.total}
                    </strong>{" "}
                    completed
                  </span>
                  <span
                    className={
                      detail.group.taskProgress.overdue > 0
                        ? "font-medium text-danger"
                        : "text-text-secondary"
                    }
                  >
                    {detail.group.taskProgress.overdue} overdue
                  </span>
                  <span className="text-text-secondary">
                    {detail.group.taskProgress.upcoming} upcoming
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Team Members ({detail.group.members.length})
                </p>
                {detail.group.members.length === 0 ? (
                  <p className="border border-border-default bg-bg-main p-3 text-sm text-text-secondary">
                    No active members.
                  </p>
                ) : (
                  <div className="divide-y divide-border-default border border-border-default bg-bg-surface">
                    {detail.group.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-medium text-text-primary">
                            {member.firstName} {member.lastName}
                          </p>
                          {member.studentNumber ? (
                            <p className="text-xs text-text-secondary">
                              {member.studentNumber}
                            </p>
                          ) : null}
                        </div>
                        {member.isLeader ? (
                          <Badge
                            variant="outline"
                            className="rounded-none border-brand-primary bg-[#EAF7FE] px-2 py-0.5 text-[11px] font-medium text-[#279FD8]"
                          >
                            Group Leader
                          </Badge>
                        ) : (
                          <span className="text-xs text-text-secondary">
                            Member
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === "reports" ? (
            <div className="space-y-5">
              <section className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Weekly Reports
                </h4>
                {detail.reports.length === 0 ? (
                  <p className="border border-border-default bg-bg-main p-3 text-sm text-text-secondary">
                    No weekly reports have been created for this group.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detail.reports.map((report) => (
                      <div
                        key={report.id}
                        className="flex flex-wrap items-center justify-between gap-2 border border-border-default bg-bg-surface p-3"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-text-primary">
                            Week {report.reportingWeek}
                          </span>
                          <ReportStatusBadge status={report.status} />
                          <ProgressBadge progress={report.overallProgress} />
                          <span className="text-xs text-text-secondary">
                            {report.evaluatedStudents}/{report.totalStudents}{" "}
                            evaluated
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onOpenReport(report.id)}
                          className="h-8 rounded-none border-border-default bg-bg-surface px-3 text-xs text-text-primary hover:bg-bg-hover"
                        >
                          Open Report
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Recent Student Evaluations
                </h4>
                {detail.evaluations.length === 0 ? (
                  <p className="border border-border-default bg-bg-main p-3 text-sm text-text-secondary">
                    No student evaluations recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detail.evaluations.map((evaluation) => (
                      <div
                        key={evaluation.id}
                        className="border border-border-default bg-bg-surface p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-text-primary">
                            {evaluation.student.firstName}{" "}
                            {evaluation.student.lastName}
                          </p>
                          <span className="text-xs text-text-secondary">
                            Week {evaluation.report.reportingWeek}
                            {evaluation.rating !== null
                              ? ` · ${ratingScale?.label ?? "Rating"}: ${evaluation.rating}`
                              : ""}
                          </span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-text-body">
                          {evaluation.feedback}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3 border-t border-border-default pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  Supervision Notes
                </h4>
                {isAdvisor ? (
                  <FeedbackComposer
                    groupId={detail.group.id}
                    members={detail.group.members}
                  />
                ) : null}
                {detail.feedback.length === 0 ? (
                  <p className="border border-border-default bg-bg-main p-3 text-sm text-text-secondary">
                    No supervision notes recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detail.feedback.map((item) => (
                      <div
                        key={item.id}
                        className="border border-border-default bg-bg-surface p-3"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <FeedbackTypeBadge type={item.type} />
                          <span className="text-xs text-text-secondary">
                            {item.student
                              ? `${item.student.firstName} ${item.student.lastName}`
                              : "Whole group"}{" "}
                            · {formatDisplayDate(item.createdAt)}
                            {item.reportingWeek
                              ? ` · Week ${item.reportingWeek}`
                              : ""}
                          </span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-text-body">
                          {item.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="space-y-2">
              {detail.tasks.length === 0 ? (
                <p className="border border-border-default bg-bg-main p-4 text-sm text-text-secondary">
                  No tasks have been planned for this group.
                </p>
              ) : (
                detail.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 border border-border-default bg-bg-surface p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary">
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        Week {task.reportingWeek} · Due{" "}
                        {formatDisplayDate(task.deadline)}
                        {task.latestPercentage !== null
                          ? ` · ${task.latestPercentage}% progress`
                          : ""}
                      </p>
                    </div>
                    <SupervisionTaskStatusBadge
                      status={task.status}
                      isOverdue={task.isOverdue}
                    />
                  </div>
                ))
              )}
            </div>
          )
        ) : null}
      </div>

      <div className="flex items-center justify-end border-t border-border-default bg-bg-main/60 px-6 py-3.5">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-9 rounded-none border-border-default bg-bg-surface px-4 text-xs font-medium text-text-primary hover:bg-bg-hover"
        >
          Close
        </Button>
      </div>
    </DialogPrimitive.Popup>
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
  return (
    <Dialog
      open={Boolean(groupId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPortal>
        <DialogOverlay />
        {groupId ? (
          <GroupDrawerInner
            key={groupId}
            groupId={groupId}
            onClose={onClose}
            isAdvisor={isAdvisor}
            ratingScale={ratingScale}
            onOpenReport={onOpenReport}
            onCreateReport={onCreateReport}
          />
        ) : null}
      </DialogPortal>
    </Dialog>
  );
}
