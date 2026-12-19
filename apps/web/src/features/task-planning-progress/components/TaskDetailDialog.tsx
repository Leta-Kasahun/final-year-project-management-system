"use client";

import { useState, type FormEvent } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Pencil, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib";
import {
  DashboardSkeleton,
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { extractZodFieldErrors, formatDisplayDate } from "@/shared/utils";
import {
  useAddAdvisorFeedback,
  useAddStudentProgress,
  useAssignTaskMember,
  useRemoveTaskAssignment,
  useTaskDetail,
  useUpdateTask,
} from "../hooks";
import {
  advisorFeedbackFormSchema,
  editTaskFormSchema,
  studentProgressFormSchema,
} from "../schemas/task.schema";
import type {
  AccessibleTaskGroup,
  TaskPriority,
  TaskStatus,
} from "../types";
import {
  formatTaskHistorySummary,
  TASK_PRIORITY_SELECT_OPTIONS,
  TASK_STATUS_SELECT_OPTIONS,
  toLocalDateTimeInput,
} from "../utils/task-ui.util";
import { TaskPriorityBadge, TaskStatusBadge } from "./TaskStatusBadges";

type DetailTab = "overview" | "team" | "history";

interface TaskDetailDialogProps {
  taskId: string | null;
  onClose: () => void;
  groups: AccessibleTaskGroup[];
  isStudent: boolean;
  isAdvisor: boolean;
}

export function TaskDetailDialog({
  taskId,
  onClose,
  groups,
  isStudent,
  isAdvisor,
}: TaskDetailDialogProps) {
  const { data, isLoading, error } = useTaskDetail(taskId);
  const task = data?.data.task;

  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [progressNote, setProgressNote] = useState("");
  const [percentage, setPercentage] = useState("");
  const [progressErrors, setProgressErrors] = useState<Record<string, string>>(
    {},
  );
  const [feedbackNote, setFeedbackNote] = useState("");
  const [feedbackError, setFeedbackError] = useState<string | undefined>();
  const [selectedAssignee, setSelectedAssignee] = useState("");

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editWeek, setEditWeek] = useState("1");
  const [editDeadline, setEditDeadline] = useState("");
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  const updateTask = useUpdateTask(taskId ?? "");
  const assignMember = useAssignTaskMember(taskId ?? "");
  const removeAssignment = useRemoveTaskAssignment(taskId ?? "");
  const addProgress = useAddStudentProgress(taskId ?? "");
  const addFeedback = useAddAdvisorFeedback(taskId ?? "");

  const taskGroup = groups.find((g) => g.id === task?.groupId);
  const assignedIds = new Set(
    task?.assignments.map((a) => a.groupMemberId) ?? [],
  );
  const unassignedMembers =
    taskGroup?.members.filter((m) => !assignedIds.has(m.groupMemberId)) ?? [];
  const unassignedOptions = unassignedMembers.map((member) => ({
    value: member.groupMemberId,
    label: `${member.student.firstName} ${member.student.lastName}${member.isLeader ? " (Leader)" : ""
      }`,
  }));

  const startEditing = () => {
    if (!task) return;
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditWeek(String(task.reportingWeek));
    setEditDeadline(toLocalDateTimeInput(task.deadline));
    setEditErrors({});
    setIsEditing(true);
    setActiveTab("team");
  };

  const handleEditSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = editTaskFormSchema.safeParse({
      title: editTitle,
      description: editDescription,
      reportingWeek: editWeek,
      deadline: editDeadline,
    });

    if (!parsed.success) {
      setEditErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setEditErrors({});
    await updateTask.mutateAsync({
      title: parsed.data.title,
      description: parsed.data.description,
      reportingWeek: parsed.data.reportingWeek,
      deadline: new Date(parsed.data.deadline).toISOString(),
    });
    setIsEditing(false);
  };

  const handleProgressSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = studentProgressFormSchema.safeParse({
      content: progressNote,
      percentage,
    });

    if (!parsed.success) {
      setProgressErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setProgressErrors({});
    const numericPercentage =
      parsed.data.percentage === "" || parsed.data.percentage === undefined
        ? undefined
        : Number(parsed.data.percentage);

    await addProgress.mutateAsync({
      content: parsed.data.content,
      ...(numericPercentage !== undefined
        ? { percentage: numericPercentage }
        : {}),
    });
    setProgressNote("");
    setPercentage("");
  };

  const handleFeedbackSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = advisorFeedbackFormSchema.safeParse({
      content: feedbackNote,
    });

    if (!parsed.success) {
      setFeedbackError(parsed.error.issues[0]?.message);
      return;
    }

    setFeedbackError(undefined);
    await addFeedback.mutateAsync({ content: parsed.data.content });
    setFeedbackNote("");
  };

  return (
    <Dialog
      open={Boolean(taskId)}
      onOpenChange={(open) => {
        if (!open) {
          setIsEditing(false);
          onClose();
        }
      }}
    >
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-3xl flex-col border-l border-border-default bg-bg-surface text-sm text-text-primary shadow-xl outline-none duration-150 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
        >
          <div className="shrink-0 border-b border-border-default bg-bg-surface px-6 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="text-lg font-semibold text-text-primary">
                  {task?.title ?? "Task Details"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-sm text-text-secondary">
                  {task
                    ? `${task.groupName} · Week ${task.reportingWeek} · Due ${formatDisplayDate(task.deadline)}`
                    : "Inspect task progress, assignees, feedback, and audit history."}
                </DialogDescription>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {task ? (
                  <>
                    <TaskPriorityBadge priority={task.priority} />
                    <TaskStatusBadge
                      status={task.status}
                      isOverdue={task.isOverdue}
                    />
                  </>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onClose}
                  aria-label="Close details"
                  className="cursor-pointer rounded-none text-text-secondary hover:text-text-primary"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            {task ? (
              <div className="mt-4 grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("overview")}
                  className={cn(
                    "cursor-pointer border px-3 py-2 text-xs font-medium transition-colors",
                    activeTab === "overview"
                      ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                      : "border-border-default bg-secondary text-text-secondary hover:bg-bg-hover hover:text-text-primary",
                  )}
                >
                  Progress &amp; Feedback ({task.progress.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("team")}
                  className={cn(
                    "cursor-pointer border px-3 py-2 text-xs font-medium transition-colors",
                    activeTab === "team"
                      ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                      : "border-border-default bg-secondary text-text-secondary hover:bg-bg-hover hover:text-text-primary",
                  )}
                >
                  {isStudent
                    ? `Team & Edit (${task.assignments.length})`
                    : `Assignees (${task.assignments.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("history")}
                  className={cn(
                    "cursor-pointer border px-3 py-2 text-xs font-medium transition-colors",
                    activeTab === "history"
                      ? "border-brand-primary bg-[#EAF7FE] text-[#279FD8]"
                      : "border-border-default bg-secondary text-text-secondary hover:bg-bg-hover hover:text-text-primary",
                  )}
                >
                  History ({task.history.length})
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {isLoading ? (
              <DashboardSkeleton />
            ) : error ? (
              <ErrorAlert error={error} title="Failed to load task details" />
            ) : task ? (
              activeTab === "overview" ? (
                <div className="space-y-5">
                  <div className="space-y-2 border border-border-default bg-bg-main/40 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                        Task Scope
                      </span>
                      {task.latestPercentage !== null ? (
                        <Badge
                          variant="outline"
                          className="rounded-none border-[#48B5E8] bg-[#EAF7FE] font-medium text-[#279FD8]"
                        >
                          {task.latestPercentage}% complete
                        </Badge>
                      ) : null}
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-body">
                      {task.description}
                    </p>
                  </div>

                  {isStudent ? (
                    <div className="grid grid-cols-1 gap-4 border border-border-default bg-bg-surface p-4 sm:grid-cols-2">
                      <FormField label="Status" htmlFor="detail-task-status">
                        <FilterSelect
                          ariaLabel="Task status"
                          value={task.status}
                          onValueChange={(value) =>
                            updateTask.mutate({ status: value as TaskStatus })
                          }
                          options={TASK_STATUS_SELECT_OPTIONS}
                          searchPlaceholder="Search status..."
                          className="!w-full"
                        />
                      </FormField>
                      <FormField label="Priority" htmlFor="detail-task-priority">
                        <FilterSelect
                          ariaLabel="Task priority"
                          value={task.priority}
                          onValueChange={(value) =>
                            updateTask.mutate({
                              priority: value as TaskPriority,
                            })
                          }
                          options={TASK_PRIORITY_SELECT_OPTIONS}
                          searchPlaceholder="Search priority..."
                          className="!w-full"
                        />
                      </FormField>
                    </div>
                  ) : null}

                  {isStudent ? (
                    <form
                      onSubmit={handleProgressSubmit}
                      className="space-y-3 border border-border-default p-4"
                      noValidate
                    >
                      <h3 className="text-sm font-semibold text-text-primary">
                        Post Progress Update
                      </h3>
                      <FormField
                        label="Update details"
                        htmlFor="task-progress-note"
                        required
                        error={progressErrors.content}
                      >
                        <textarea
                          id="task-progress-note"
                          value={progressNote}
                          onChange={(e) => {
                            setProgressNote(e.target.value);
                            setProgressErrors((p) => ({ ...p, content: "" }));
                          }}
                          rows={3}
                          placeholder="Describe completed work, blockers, or evidence..."
                          className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
                        />
                      </FormField>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <FormField
                          label="Completion % (optional)"
                          htmlFor="task-progress-pct"
                          error={progressErrors.percentage}
                        >
                          <Input
                            id="task-progress-pct"
                            type="number"
                            min={0}
                            max={100}
                            value={percentage}
                            onChange={(e) => {
                              setPercentage(e.target.value);
                              setProgressErrors((p) => ({
                                ...p,
                                percentage: "",
                              }));
                            }}
                            placeholder="0 – 100"
                            className="h-10 w-44 rounded-none border-border-default"
                          />
                        </FormField>
                        <LoadingButton
                          type="submit"
                          isLoading={addProgress.isPending}
                          loadingText="Saving..."
                          className="h-10 bg-brand-primary px-5 text-white hover:bg-brand-hover"
                        >
                          Save Progress
                        </LoadingButton>
                      </div>
                    </form>
                  ) : null}

                  {isAdvisor ? (
                    <form
                      onSubmit={handleFeedbackSubmit}
                      className="space-y-3 border border-border-default p-4"
                      noValidate
                    >
                      <h3 className="text-sm font-semibold text-text-primary">
                        Advisor Task Feedback
                      </h3>
                      <FormField
                        label="Feedback"
                        htmlFor="task-advisor-feedback"
                        required
                        error={feedbackError}
                      >
                        <textarea
                          id="task-advisor-feedback"
                          value={feedbackNote}
                          onChange={(e) => {
                            setFeedbackNote(e.target.value);
                            setFeedbackError(undefined);
                          }}
                          rows={3}
                          placeholder="Provide feedback or recommendations on this task..."
                          className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
                        />
                      </FormField>
                      <div className="flex justify-end">
                        <LoadingButton
                          type="submit"
                          isLoading={addFeedback.isPending}
                          loadingText="Submitting..."
                          className="h-10 bg-brand-primary px-5 text-white hover:bg-brand-hover"
                        >
                          Submit Feedback
                        </LoadingButton>
                      </div>
                    </form>
                  ) : null}

                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                      Updates &amp; Feedback ({task.progress.length})
                    </h3>
                    {task.progress.length === 0 ? (
                      <div className="border border-border-default bg-bg-main/40 p-4 text-sm text-text-secondary">
                        No progress updates or advisor feedback recorded yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-border-default border border-border-default">
                        {task.progress.map((entry) => {
                          const isAdvisorEntry =
                            entry.type === "ADVISOR_FEEDBACK";
                          return (
                            <div
                              key={entry.id}
                              className={cn(
                                "space-y-1.5 p-3.5",
                                isAdvisorEntry ? "bg-[#EAF7FE]/60" : "bg-bg-surface",
                              )}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-text-primary">
                                    {entry.author.firstName}{" "}
                                    {entry.author.lastName}
                                  </span>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "rounded-none font-medium",
                                      isAdvisorEntry
                                        ? "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
                                        : "border-border-default bg-secondary text-text-body",
                                    )}
                                  >
                                    {isAdvisorEntry
                                      ? "Advisor Feedback"
                                      : "Student Update"}
                                  </Badge>
                                  {entry.percentage !== null ? (
                                    <Badge
                                      variant="outline"
                                      className="rounded-none border-border-default bg-bg-surface font-medium text-text-primary"
                                    >
                                      {entry.percentage}%
                                    </Badge>
                                  ) : null}
                                </div>
                                <span className="text-text-secondary">
                                  {formatDisplayDate(entry.createdAt)}
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap text-sm text-text-body">
                                {entry.content}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              ) : activeTab === "team" ? (
                <div className="space-y-5">
                  <section className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                      Assigned Members ({task.assignments.length})
                    </h3>

                    {task.assignments.length === 0 ? (
                      <div className="border border-border-default bg-bg-main/40 p-4 text-sm text-text-secondary">
                        No members assigned yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-border-default border border-border-default">
                        {task.assignments.map((assignment) => (
                          <div
                            key={assignment.id}
                            className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
                          >
                            <div>
                              <span className="font-medium text-text-primary">
                                {assignment.student.firstName}{" "}
                                {assignment.student.lastName}
                              </span>
                              {assignment.student.studentId ? (
                                <span className="ml-2 text-xs text-text-secondary">
                                  ({assignment.student.studentId})
                                </span>
                              ) : null}
                            </div>
                            {isStudent ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={removeAssignment.isPending}
                                onClick={() =>
                                  removeAssignment.mutate(assignment.id)
                                }
                                className="h-8 cursor-pointer rounded-none border-border-default text-xs text-[#DC2626] hover:bg-[#FEF2F2]"
                              >
                                Remove
                              </Button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}

                    {isStudent && unassignedOptions.length > 0 ? (
                      <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                        <FilterSelect
                          ariaLabel="Assign member"
                          value={selectedAssignee}
                          onValueChange={setSelectedAssignee}
                          options={unassignedOptions}
                          placeholder="Select member to assign..."
                          searchPlaceholder="Search members..."
                          className="!w-full sm:flex-1"
                        />
                        <LoadingButton
                          type="button"
                          isLoading={assignMember.isPending}
                          loadingText="Assigning..."
                          disabled={!selectedAssignee}
                          onClick={async () => {
                            if (!selectedAssignee) return;
                            await assignMember.mutateAsync(selectedAssignee);
                            setSelectedAssignee("");
                          }}
                          className="h-10 bg-brand-primary px-4 text-white hover:bg-brand-hover"
                        >
                          Assign Member
                        </LoadingButton>
                      </div>
                    ) : null}
                  </section>

                  {isStudent ? (
                    <section className="space-y-3 border-t border-border-default pt-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                          Task Details
                        </h3>
                        {!isEditing ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={startEditing}
                            className="h-8 cursor-pointer rounded-none border-border-default text-xs"
                          >
                            <Pencil className="size-3.5" />
                            <span>Edit Task</span>
                          </Button>
                        ) : null}
                      </div>

                      {isEditing ? (
                        <form
                          onSubmit={handleEditSubmit}
                          className="space-y-4 border border-border-default bg-bg-main/40 p-4"
                          noValidate
                        >
                          <FormField
                            label="Task Title"
                            htmlFor="edit-task-title"
                            required
                            error={editErrors.title}
                          >
                            <Input
                              id="edit-task-title"
                              value={editTitle}
                              maxLength={150}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="h-10 rounded-none border-border-default bg-bg-surface"
                            />
                          </FormField>

                          <FormField
                            label="Description"
                            htmlFor="edit-task-desc"
                            required
                            error={editErrors.description}
                          >
                            <textarea
                              id="edit-task-desc"
                              value={editDescription}
                              maxLength={5000}
                              onChange={(e) =>
                                setEditDescription(e.target.value)
                              }
                              rows={3}
                              className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
                            />
                          </FormField>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <FormField
                              label="Reporting Week"
                              htmlFor="edit-task-week"
                              required
                              error={editErrors.reportingWeek}
                            >
                              <Input
                                id="edit-task-week"
                                type="number"
                                min={1}
                                value={editWeek}
                                onChange={(e) => setEditWeek(e.target.value)}
                                className="h-10 rounded-none border-border-default bg-bg-surface"
                              />
                            </FormField>

                            <FormField
                              label="Deadline"
                              htmlFor="edit-task-deadline"
                              required
                              error={editErrors.deadline}
                            >
                              <Input
                                id="edit-task-deadline"
                                type="datetime-local"
                                value={editDeadline}
                                onChange={(e) =>
                                  setEditDeadline(e.target.value)
                                }
                                className="h-10 rounded-none border-border-default bg-bg-surface"
                              />
                            </FormField>
                          </div>

                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setIsEditing(false)}
                              className="h-9 cursor-pointer rounded-none border-border-default"
                            >
                              Cancel
                            </Button>
                            <LoadingButton
                              type="submit"
                              isLoading={updateTask.isPending}
                              loadingText="Saving..."
                              className="h-9 bg-brand-primary px-4 text-white hover:bg-brand-hover"
                            >
                              Save Changes
                            </LoadingButton>
                          </div>
                        </form>
                      ) : (
                        <div className="border border-border-default p-4 text-sm text-text-body">
                          <p>
                            <span className="font-medium text-text-primary">
                              Reporting Week:{" "}
                            </span>
                            Week {task.reportingWeek}
                          </p>
                          <p className="mt-1">
                            <span className="font-medium text-text-primary">
                              Deadline:{" "}
                            </span>
                            {new Date(task.deadline).toLocaleString()}
                          </p>
                        </div>
                      )}
                    </section>
                  ) : null}
                </div>
              ) : (
                <section className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    Task Audit History ({task.history.length})
                  </h3>
                  {task.history.length === 0 ? (
                    <div className="border border-border-default bg-bg-main/40 p-4 text-sm text-text-secondary">
                      No history recorded yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-border-default border border-border-default">
                      {task.history.map((item) => (
                        <div key={item.id} className="space-y-1 p-3.5 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-text-primary">
                              {formatTaskHistorySummary(item)}
                            </span>
                            <span className="text-xs text-text-secondary">
                              {formatDisplayDate(item.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-text-secondary">
                            By {item.actor.firstName} {item.actor.lastName}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )
            ) : null}
          </div>

          <div className="flex shrink-0 justify-end border-t border-border-default bg-bg-main/60 px-6 py-3.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-none border-border-default bg-bg-surface px-4 text-text-primary"
            >
              Close
            </Button>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}

