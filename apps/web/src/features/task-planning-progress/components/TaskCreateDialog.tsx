"use client";

import { useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DatePicker, FormField, LoadingButton } from "@/shared/components";
import { useCreateTask } from "../hooks";
import type { AccessibleTaskGroup, TaskPriority } from "../types";

interface TaskCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: AccessibleTaskGroup[];
}

export function TaskCreateDialog({
  open,
  onOpenChange,
  groups,
}: TaskCreateDialogProps) {
  const defaultGroupId = groups[0]?.id ?? "";
  const [groupId, setGroupId] = useState(defaultGroupId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [reportingWeek, setReportingWeek] = useState("1");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlineTime, setDeadlineTime] = useState("23:59");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useCreateTask();
  const activeGroupId = groupId || defaultGroupId;
  const activeGroup = groups.find((g) => g.id === activeGroupId);

  const toggleMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!activeGroupId) {
      setFormError("Please select a project group.");
      return;
    }
    if (title.trim().length < 3) {
      setFormError("Title must be at least 3 characters.");
      return;
    }
    if (!description.trim()) {
      setFormError("Description is required.");
      return;
    }
    if (!deadlineDate) {
      setFormError("Deadline date is required.");
      return;
    }

    const isoDeadline = new Date(
      `${deadlineDate}T${deadlineTime || "23:59"}`,
    ).toISOString();

    await createMutation.mutateAsync({
      groupId: activeGroupId,
      title: title.trim(),
      description: description.trim(),
      reportingWeek: Number(reportingWeek) || 1,
      deadline: isoDeadline,
      priority,
      assigneeMemberIds: selectedMembers,
    });

    setTitle("");
    setDescription("");
    setDeadlineDate("");
    setDeadlineTime("23:59");
    setSelectedMembers([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-none border-[#E2E8F0] bg-white">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            Create Project Task
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <p className="border border-[#FECACA] bg-[#FEF2F2] p-2 text-xs text-[#DC2626]">
              {formError}
            </p>
          ) : null}

          {groups.length > 1 ? (
            <FormField label="Project Group" htmlFor="task-group" required>
              <select
                id="task-group"
                value={activeGroupId}
                onChange={(e) => {
                  setGroupId(e.target.value);
                  setSelectedMembers([]);
                }}
                className="h-10 w-full rounded-none border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
              >
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.academicCycleName})
                  </option>
                ))}
              </select>
            </FormField>
          ) : null}

          <FormField label="Task Title" htmlFor="task-title" required>
            <Input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Implement authentication API"
              className="h-10 rounded-none border-[#E2E8F0]"
            />
          </FormField>

          <FormField label="Description" htmlFor="task-desc" required>
            <textarea
              id="task-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Describe deliverables and acceptance criteria"
              className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Reporting Week" htmlFor="task-week" required>
              <Input
                id="task-week"
                type="number"
                min={1}
                value={reportingWeek}
                onChange={(e) => setReportingWeek(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>

            <FormField label="Priority" htmlFor="task-priority" required>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="h-10 w-full rounded-none border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
              </select>
            </FormField>

            <FormField label="Deadline Date" htmlFor="task-deadline-date" required>
              <DatePicker
                id="task-deadline-date"
                value={deadlineDate}
                onChange={setDeadlineDate}
                placeholder="Select date"
                className="w-full"
              />
            </FormField>

            <FormField label="Deadline Time" htmlFor="task-deadline-time">
              <Input
                id="task-deadline-time"
                type="time"
                value={deadlineTime}
                disabled={!deadlineDate}
                onChange={(e) => setDeadlineTime(e.target.value)}
                className="h-10 rounded-none border-[#E2E8F0]"
              />
            </FormField>
          </div>

          {activeGroup && activeGroup.members.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#0F172A]">
                Assign Group Members
              </p>
              <div className="grid grid-cols-1 gap-2 border border-[#E2E8F0] p-3 sm:grid-cols-2">
                {activeGroup.members.map((member) => {
                  const checked = selectedMembers.includes(member.groupMemberId);
                  return (
                    <label
                      key={member.groupMemberId}
                      className="flex cursor-pointer items-center gap-2 text-sm text-[#334155]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member.groupMemberId)}
                        className="size-4 accent-[#48B5E8]"
                      />
                      <span className="truncate">
                        {member.student.firstName} {member.student.lastName}
                        {member.isLeader ? " (Leader)" : ""}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-10 border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
            >
              Cancel
            </button>
            <LoadingButton
              type="submit"
              isLoading={createMutation.isPending}
              className="h-10 rounded-none bg-[#48B5E8] px-4 text-sm font-medium text-white hover:bg-[#279FD8]"
            >
              Create Task
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
