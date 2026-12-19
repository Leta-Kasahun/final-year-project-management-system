"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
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
  FormSkeleton,
  LoadingButton,
  SearchHighlight,
} from "@/shared/components";
import type { SelectOption } from "@/shared/types";
import { extractZodFieldErrors } from "@/shared/utils";
import { useCreateGroup, useCycleRegistrations } from "../hooks/use-academic";
import { createGroupFormSchema } from "../schemas";

interface CreateGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultCycleId: string;
  cycleOptions: readonly SelectOption[];
  isLoadingCycles: boolean;
  cyclesError: unknown;
  onCreated?: () => void;
}

export function CreateGroupDialog({
  open,
  onOpenChange,
  defaultCycleId,
  cycleOptions,
  isLoadingCycles,
  cyclesError,
  onCreated,
}: CreateGroupDialogProps) {
  const createGroup = useCreateGroup();
  const [selectedCycleId, setSelectedCycleId] = useState("");
  const [groupName, setGroupName] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentQuery, setStudentQuery] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const effectiveCycleId = selectedCycleId || defaultCycleId;
  const registrationsQuery = useCycleRegistrations(
    open ? effectiveCycleId || undefined : undefined,
  );

  const studentOptions = useMemo<SelectOption[]>(() => {
    const regs = registrationsQuery.data ?? [];
    return regs
      .filter((reg) => reg.student.memberships.length === 0)
      .map((reg) => ({
        value: reg.student.user.id,
        label: `${reg.student.user.firstName} ${reg.student.user.lastName} (${reg.student.user.studentId || reg.student.user.username})`,
      }));
  }, [registrationsQuery.data]);

  const filteredStudents = useMemo(() => {
    const query = studentQuery.trim().toLowerCase();
    if (!query) return studentOptions;
    return studentOptions.filter((student) =>
      student.label.toLowerCase().includes(query),
    );
  }, [studentOptions, studentQuery]);

  const selectedSet = useMemo(
    () => new Set(selectedStudentIds),
    [selectedStudentIds],
  );

  const resetForm = () => {
    setSelectedCycleId("");
    setGroupName("");
    setSelectedStudentIds([]);
    setStudentQuery("");
    setFieldErrors({});
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
      createGroup.reset();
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

  const toggleStudent = (studentId: string) => {
    clearFieldError("studentUserIds");
    setSelectedStudentIds((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      }
      if (prev.length >= 5) return prev;
      return [...prev, studentId];
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = createGroupFormSchema.safeParse({
      name: groupName,
      cycleId: effectiveCycleId,
      studentUserIds: selectedStudentIds,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    createGroup.mutate(parsed.data, {
      onSuccess: () => {
        onCreated?.();
        handleOpenChange(false);
      },
    });
  };

  const cannotSubmit =
    createGroup.isPending ||
    isLoadingCycles ||
    registrationsQuery.isLoading ||
    cycleOptions.length === 0 ||
    studentOptions.length < 3;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-none border-border-default bg-bg-surface sm:max-w-3xl">
        <DialogHeader className="border-b border-border-default pb-3">
          <DialogTitle className="text-lg font-semibold text-text-primary">
            New Project Group
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          <ErrorAlert
            error={createGroup.error}
            title="Unable to create project group"
            onDismiss={() => createGroup.reset()}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Academic cycle"
              htmlFor="group-cycle"
              required
              error={fieldErrors.cycleId}
            >
              {isLoadingCycles ? (
                <FormSkeleton fields={1} />
              ) : cyclesError ? (
                <ErrorAlert
                  error={cyclesError}
                  title="Unable to load cycles"
                />
              ) : (
                <FilterSelect
                  ariaLabel="Academic cycle"
                  value={effectiveCycleId}
                  onValueChange={(value) => {
                    setSelectedCycleId(value);
                    setSelectedStudentIds([]);
                    setStudentQuery("");
                    clearFieldError("cycleId");
                    clearFieldError("studentUserIds");
                  }}
                  options={cycleOptions}
                  placeholder="Select cycle"
                  searchPlaceholder="Search cycles..."
                  className="!w-full"
                />
              )}
            </FormField>

            <FormField
              label="Group name"
              htmlFor="group-name"
              required
              error={fieldErrors.name}
            >
              <Input
                id="group-name"
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  clearFieldError("name");
                }}
                maxLength={100}
                placeholder="e.g. Software Group 1"
                className="h-10 rounded-none border-border-default"
              />
            </FormField>
          </div>

          <FormField
            label="Registered students (3–5 required)"
            htmlFor="group-student-search"
            required
            error={fieldErrors.studentUserIds}
            hint="Showing ungrouped students registered in the selected academic cycle."
          >
            {!effectiveCycleId ? (
              <div className="border border-border-default bg-bg-main px-3 py-6 text-center text-sm text-text-secondary">
                Select an academic cycle first to view registered students.
              </div>
            ) : registrationsQuery.isLoading ? (
              <FormSkeleton fields={2} />
            ) : registrationsQuery.error ? (
              <ErrorAlert
                error={registrationsQuery.error}
                title="Unable to load registered students"
              />
            ) : (
              <div className="border border-border-default bg-bg-surface">
                <div className="flex flex-col gap-2 border-b border-border-default bg-bg-main p-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-secondary" />
                    <Input
                      id="group-student-search"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Search registered students..."
                      className="h-9 rounded-none border-border-default bg-bg-surface pl-8 text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-text-secondary">
                    <span>
                      Selected: {selectedStudentIds.length} / 5 (
                      {studentOptions.length} available)
                    </span>
                    {selectedStudentIds.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setSelectedStudentIds([])}
                        className="cursor-pointer font-medium text-text-secondary hover:text-text-primary hover:underline"
                      >
                        Unselect all
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="max-h-52 divide-y divide-border-default overflow-y-auto">
                  {filteredStudents.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-text-secondary">
                      {studentOptions.length === 0
                        ? "No available registered students in this cycle. Register students under Academic Cycles first."
                        : "No matching students found."}
                    </p>
                  ) : (
                    filteredStudents.map((student) => {
                      const isChecked = selectedSet.has(student.value);
                      const isLimitReached =
                        !isChecked && selectedStudentIds.length >= 5;

                      return (
                        <label
                          key={student.value}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2 text-sm transition-colors",
                            isLimitReached
                              ? "cursor-not-allowed opacity-50"
                              : "cursor-pointer",
                            isChecked
                              ? "bg-[#EAF7FE] text-text-primary"
                              : !isLimitReached && "hover:bg-bg-hover",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={isLimitReached}
                            onChange={() => toggleStudent(student.value)}
                            className="size-4 shrink-0 cursor-pointer accent-[#48B5E8] disabled:cursor-not-allowed"
                          />
                          <span className="font-medium text-text-primary">
                            <SearchHighlight
                              text={student.label}
                              query={studentQuery}
                            />
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </FormField>

          <div className="flex items-center justify-end gap-2 border-t border-border-default pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="h-10 rounded-none border-border-default"
            >
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              isLoading={createGroup.isPending}
              loadingText="Creating..."
              disabled={cannotSubmit}
              className="h-10 bg-brand-primary px-4 text-white hover:bg-brand-hover"
            >
              Create Group
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
