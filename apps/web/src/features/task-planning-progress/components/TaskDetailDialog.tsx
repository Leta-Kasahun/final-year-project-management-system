"use client";

import { useState, type FormEvent } from "react";
import { Pencil, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import {
  useAddAdvisorFeedback,
  useAddStudentProgress,
  useAssignTaskMember,
  useRemoveTaskAssignment,
  useTaskDetail,
  useUpdateTask,
} from "../hooks";
import type {
  AccessibleTaskGroup,
  TaskPriority,
  TaskStatus,
} from "../types";
import { TaskPriorityBadge, TaskStatusBadge } from "./TaskStatusBadges";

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

  const [progressNote, setProgressNote] = useState("");
  const [percentage, setPercentage] = useState("");
  const [feedbackNote, setFeedbackNote] = useState("");
  const [selectedAssignee, setSelectedAssignee] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editWeek, setEditWeek] = useState("1");
  const [editDeadline, setEditDeadline] = useState("");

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

  const startEditing = () => {
    if (!task) return;
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditWeek(String(task.reportingWeek));
    const localIso = new Date(
      new Date(task.deadline).getTime() -
        new Date(task.deadline).getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16);
    setEditDeadline(localIso);
    setIsEditing(true);
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || !editDescription.trim() || !editDeadline) return;
    await updateTask.mutateAsync({
      title: editTitle.trim(),
      description: editDescription.trim(),
      reportingWeek: Number(editWeek) || 1,
      deadline: new Date(editDeadline).toISOString(),
    });
    setIsEditing(false);
  };

  const handleProgressSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!progressNote.trim()) return;
    await addProgress.mutateAsync({
      content: progressNote.trim(),
      ...(percentage !== "" ? { percentage: Number(percentage) } : {}),
    });
    setProgressNote("");
    setPercentage("");
  };

  const handleFeedbackSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!feedbackNote.trim()) return;
    await addFeedback.mutateAsync({ content: feedbackNote.trim() });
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
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-none border-[#E2E8F0] bg-white">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle className="text-lg font-semibold text-[#0F172A]">
              {task?.title ?? "Task Details"}
            </DialogTitle>
            {isStudent && task && !isEditing ? (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1.5 border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#3A5578] hover:bg-[#EAF0F6] cursor-pointer"
              >
                <Pencil className="size-3.5" />
                Edit
              </button>
            ) : null}
          </div>
        </DialogHeader>

        {isLoading ? (
          <p className="py-6 text-sm text-[#64748B]">Loading task details...</p>
        ) : error ? (
          <ErrorAlert error={error} title="Failed to load task details" />
        ) : task ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <TaskStatusBadge
                  status={task.status}
                  isOverdue={task.isOverdue}
                />
                <TaskPriorityBadge priority={task.priority} />
                <span className="text-xs text-[#64748B]">
                  Week {task.reportingWeek} • Due{" "}
                  {new Date(task.deadline).toLocaleString()}
                </span>
              </div>
              <span className="text-xs font-medium text-[#3A5578]">
                {task.groupName}
              </span>
            </div>

            {isEditing ? (
              <form
                onSubmit={handleEditSubmit}
                className="space-y-3 border border-[#E2E8F0] bg-[#F8FAFC] p-3"
              >
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Task title"
                  className="h-9 rounded-none border-[#E2E8F0] bg-white"
                />
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  placeholder="Task description"
                  className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    type="number"
                    min={1}
                    value={editWeek}
                    onChange={(e) => setEditWeek(e.target.value)}
                    placeholder="Reporting Week"
                    className="h-9 rounded-none border-[#E2E8F0] bg-white"
                  />
                  <Input
                    type="datetime-local"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="h-9 rounded-none border-[#E2E8F0] bg-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="h-8 border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#334155]"
                  >
                    Cancel
                  </button>
                  <LoadingButton
                    type="submit"
                    isLoading={updateTask.isPending}
                    className="h-8 rounded-none bg-[#48B5E8] px-3 text-xs font-medium text-white hover:bg-[#279FD8]"
                  >
                    Save Changes
                  </LoadingButton>
                </div>
              </form>
            ) : (
              <p className="whitespace-pre-wrap text-sm text-[#334155]">
                {task.description}
              </p>
            )}

            {isStudent ? (
              <div className="grid grid-cols-1 gap-3 border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475569]">
                    Update Status
                  </label>
                  <select
                    value={task.status}
                    disabled={updateTask.isPending}
                    onChange={(e) =>
                      updateTask.mutate({ status: e.target.value as TaskStatus })
                    }
                    className="h-9 w-full rounded-none border border-[#E2E8F0] bg-white px-2 text-sm"
                  >
                    <option value="NOT_STARTED">Not Started</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="BLOCKED">Blocked</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#475569]">
                    Update Priority
                  </label>
                  <select
                    value={task.priority}
                    disabled={updateTask.isPending}
                    onChange={(e) =>
                      updateTask.mutate({
                        priority: e.target.value as TaskPriority,
                      })
                    }
                    className="h-9 w-full rounded-none border border-[#E2E8F0] bg-white px-2 text-sm"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                  </select>
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#0F172A]">
                Assigned Members ({task.assignments.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {task.assignments.length === 0 ? (
                  <span className="text-xs text-[#64748B]">
                    No members assigned yet.
                  </span>
                ) : (
                  task.assignments.map((assignment) => (
                    <span
                      key={assignment.id}
                      className="inline-flex items-center gap-1.5 border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#0F172A]"
                    >
                      {assignment.student.firstName}{" "}
                      {assignment.student.lastName}
                      {isStudent ? (
                        <button
                          type="button"
                          onClick={() => removeAssignment.mutate(assignment.id)}
                          className="text-[#64748B] hover:text-[#DC2626]"
                          aria-label="Remove assignee"
                        >
                          <X className="size-3.5" />
                        </button>
                      ) : null}
                    </span>
                  ))
                )}
              </div>

              {isStudent && unassignedMembers.length > 0 ? (
                <div className="flex gap-2 pt-1">
                  <select
                    value={selectedAssignee}
                    onChange={(e) => setSelectedAssignee(e.target.value)}
                    className="h-9 flex-1 rounded-none border border-[#E2E8F0] bg-white px-2 text-sm"
                  >
                    <option value="">Select member to assign...</option>
                    {unassignedMembers.map((member) => (
                      <option
                        key={member.groupMemberId}
                        value={member.groupMemberId}
                      >
                        {member.student.firstName} {member.student.lastName}
                      </option>
                    ))}
                  </select>
                  <LoadingButton
                    type="button"
                    isLoading={assignMember.isPending}
                    disabled={!selectedAssignee}
                    onClick={async () => {
                      if (!selectedAssignee) return;
                      await assignMember.mutateAsync(selectedAssignee);
                      setSelectedAssignee("");
                    }}
                    className="h-9 rounded-none bg-[#3A5578] px-3 text-xs font-medium text-white hover:bg-[#2D4565]"
                  >
                    Assign
                  </LoadingButton>
                </div>
              ) : null}
            </div>

            {isStudent ? (
              <form
                onSubmit={handleProgressSubmit}
                className="space-y-2 border border-[#E2E8F0] p-3"
              >
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  Post Progress Update
                </h4>
                <textarea
                  value={progressNote}
                  onChange={(e) => setProgressNote(e.target.value)}
                  rows={2}
                  placeholder="Describe work completed, blockers, or evidence..."
                  className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={percentage}
                    onChange={(e) => setPercentage(e.target.value)}
                    placeholder="Completion % (optional)"
                    className="h-9 w-48 rounded-none border-[#E2E8F0]"
                  />
                  <LoadingButton
                    type="submit"
                    isLoading={addProgress.isPending}
                    className="h-9 rounded-none bg-[#48B5E8] px-4 text-xs font-medium text-white hover:bg-[#279FD8]"
                  >
                    Save Progress
                  </LoadingButton>
                </div>
              </form>
            ) : null}

            {isAdvisor ? (
              <form
                onSubmit={handleFeedbackSubmit}
                className="space-y-2 border border-[#E2E8F0] p-3"
              >
                <h4 className="text-sm font-semibold text-[#0F172A]">
                  Advisor Task Feedback
                </h4>
                <textarea
                  value={feedbackNote}
                  onChange={(e) => setFeedbackNote(e.target.value)}
                  rows={2}
                  placeholder="Provide feedback or recommendations on this task..."
                  className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
                />
                <div className="flex justify-end">
                  <LoadingButton
                    type="submit"
                    isLoading={addFeedback.isPending}
                    className="h-9 rounded-none bg-[#3A5578] px-4 text-xs font-medium text-white hover:bg-[#2D4565]"
                  >
                    Submit Feedback
                  </LoadingButton>
                </div>
              </form>
            ) : null}

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#0F172A]">
                Progress & Advisor Feedback ({task.progress.length})
              </h4>
              {task.progress.length === 0 ? (
                <p className="text-xs text-[#64748B]">No updates yet.</p>
              ) : (
                <div className="space-y-2">
                  {task.progress.map((entry) => (
                    <div
                      key={entry.id}
                      className="border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-medium text-[#0F172A]">
                        <span>
                          {entry.author.firstName} {entry.author.lastName} (
                          {entry.type === "ADVISOR_FEEDBACK"
                            ? "Advisor Feedback"
                            : "Student Update"}
                          )
                        </span>
                        <span className="text-[#64748B]">
                          {entry.percentage !== null
                            ? `${entry.percentage}% • `
                            : ""}
                          {new Date(entry.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[#334155]">
                        {entry.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#0F172A]">
                Task History ({task.history.length})
              </h4>
              {task.history.length === 0 ? (
                <p className="text-xs text-[#64748B]">No history recorded.</p>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto border border-[#E2E8F0] p-2 text-xs">
                  {task.history.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between border-b border-[#F1F5F9] pb-1 last:border-b-0"
                    >
                      <span className="text-[#334155]">
                        <strong>{item.action}</strong> by{" "}
                        {item.actor.firstName} {item.actor.lastName}
                      </span>
                      <span className="text-[#64748B]">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
