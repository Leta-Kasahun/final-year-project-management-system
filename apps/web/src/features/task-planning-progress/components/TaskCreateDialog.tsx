"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { extractZodFieldErrors } from "@/shared/utils";
import { useCreateTask } from "../hooks";
import { createTaskFormSchema } from "../schemas/task.schema";
import type { AccessibleTaskGroup, TaskPriority } from "../types";
import { TASK_PRIORITY_SELECT_OPTIONS } from "../utils/task-ui.util";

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
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const createMutation = useCreateTask();
  const activeGroupId = groupId || defaultGroupId;
  const activeGroup = groups.find((g) => g.id === activeGroupId);

  const groupOptions = useMemo(
    () =>
      groups.map((group) => ({
        value: group.id,
        label: `${group.name} (${group.academicCycleName})`,
      })),
    [groups],
  );

  const resetForm = () => {
    setGroupId(defaultGroupId);
    setTitle("");
    setDescription("");
    setReportingWeek("1");
    setDeadline("");
    setPriority("MEDIUM");
    setSelectedMembers([]);
    setFieldErrors({});
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
      createMutation.reset();
    }
    onOpenChange(nextOpen);
  };

  const clearFieldError = (field: string) => {
    if (!fieldErrors[field]) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const toggleMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  };

  const selectAllMembers = () => {
    if (!activeGroup) return;
    setSelectedMembers(activeGroup.members.map((m) => m.groupMemberId));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = createTaskFormSchema.safeParse({
      groupId: activeGroupId,
      title,
      description,
      reportingWeek,
      deadline,
      priority,
      assigneeMemberIds: selectedMembers,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    try {
      await createMutation.mutateAsync({
        groupId: parsed.data.groupId,
        title: parsed.data.title,
        description: parsed.data.description,
        reportingWeek: parsed.data.reportingWeek,
        deadline: new Date(parsed.data.deadline).toISOString(),
        priority: parsed.data.priority,
        assigneeMemberIds: parsed.data.assigneeMemberIds,
      });
      handleOpenChange(false);
    } catch {
      // Handled visually via ErrorAlert using createMutation.error
    }
  };

  const allMembersSelected =
    Boolean(activeGroup?.members.length) &&
    selectedMembers.length === activeGroup?.members.length;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none border-border-default bg-bg-surface sm:max-w-2xl">
        <DialogHeader className="border-b border-border-default pb-3">
          <DialogTitle className="text-lg font-semibold text-text-primary">
            New Project Task
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          <ErrorAlert
            error={createMutation.error}
            title="Unable to create task"
            onDismiss={() => createMutation.reset()}
          />

          {groups.length > 1 ? (
            <FormField
              label="Project Group"
              htmlFor="task-group"
              required
              error={fieldErrors.groupId}
            >
              <FilterSelect
                ariaLabel="Project Group"
                value={activeGroupId}
                onValueChange={(value) => {
                  setGroupId(value);
                  setSelectedMembers([]);
                  clearFieldError("groupId");
                }}
                options={groupOptions}
                placeholder="Select project group"
                searchPlaceholder="Search groups..."
                className="!w-full"
              />
            </FormField>
          ) : null}

          <FormField
            label="Task Title"
            htmlFor="task-title"
            required
            error={fieldErrors.title}
          >
            <Input
              id="task-title"
              value={title}
              maxLength={150}
              onChange={(e) => {
                setTitle(e.target.value);
                clearFieldError("title");
              }}
              placeholder="e.g. Implement authentication API"
              className="h-10 rounded-none border-border-default"
            />
          </FormField>

          <FormField
            label="Description"
            htmlFor="task-desc"
            required
            error={fieldErrors.description}
          >
            <textarea
              id="task-desc"
              value={description}
              maxLength={5000}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError("description");
              }}
              rows={3}
              placeholder="Describe deliverables and acceptance criteria"
              className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              label="Reporting Week"
              htmlFor="task-week"
              required
              error={fieldErrors.reportingWeek}
            >
              <Input
                id="task-week"
                type="number"
                min={1}
                value={reportingWeek}
                onChange={(e) => {
                  setReportingWeek(e.target.value);
                  clearFieldError("reportingWeek");
                }}
                className="h-10 rounded-none border-border-default"
              />
            </FormField>

            <FormField
              label="Priority"
              htmlFor="task-priority"
              required
              error={fieldErrors.priority}
            >
              <FilterSelect
                ariaLabel="Priority"
                value={priority}
                onValueChange={(val) => {
                  setPriority(val as TaskPriority);
                  clearFieldError("priority");
                }}
                options={TASK_PRIORITY_SELECT_OPTIONS}
                placeholder="Select priority"
                searchPlaceholder="Filter priority..."
                className="!w-full"
              />
            </FormField>

            <FormField
              label="Deadline"
              htmlFor="task-deadline"
              required
              error={fieldErrors.deadline}
            >
              <Input
                id="task-deadline"
                type="datetime-local"
                value={deadline}
                onChange={(e) => {
                  setDeadline(e.target.value);
                  clearFieldError("deadline");
                }}
                className="h-10 rounded-none border-border-default"
              />
            </FormField>
          </div>

          {activeGroup && activeGroup.members.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-text-primary">
                  Assign Group Members ({selectedMembers.length} selected)
                </span>
                <div className="flex items-center gap-3 text-xs">
                  {!allMembersSelected ? (
                    <button
                      type="button"
                      onClick={selectAllMembers}
                      className="cursor-pointer font-medium text-brand-hover hover:underline"
                    >
                      Select all
                    </button>
                  ) : null}
                  {selectedMembers.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setSelectedMembers([])}
                      className="cursor-pointer font-medium text-text-secondary hover:text-text-primary hover:underline"
                    >
                      Unselect all
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 divide-y divide-border-default border border-border-default sm:grid-cols-2 sm:divide-y-0">
                {activeGroup.members.map((member) => {
                  const checked = selectedMembers.includes(
                    member.groupMemberId,
                  );
                  return (
                    <label
                      key={member.groupMemberId}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 px-3 py-2.5 text-sm transition-colors",
                        checked
                          ? "bg-[#EAF7FE] text-text-primary"
                          : "hover:bg-bg-hover text-text-body",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member.groupMemberId)}
                        className="size-4 shrink-0 cursor-pointer accent-[#48B5E8]"
                      />
                      <span className="font-medium">
                        {member.student.firstName} {member.student.lastName}
                        {member.isLeader ? " (Leader)" : ""}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-border-default pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="h-10 cursor-pointer rounded-none border-border-default"
            >
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              isLoading={createMutation.isPending}
              loadingText="Creating..."
              className="h-10 bg-brand-primary px-5 text-white hover:bg-brand-hover"
            >
              Create Task
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
