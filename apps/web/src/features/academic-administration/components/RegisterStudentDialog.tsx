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
import { useCycleRegistrations, useRegisterStudents } from "../hooks/use-academic";
import { batchStudentRegistrationFormSchema } from "../schemas";

interface RegisterStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCycleId: string;
  cycleOptions: readonly SelectOption[];
  studentOptions: readonly SelectOption[];
  isLoadingCycles: boolean;
  isLoadingStudents: boolean;
  cyclesError: unknown;
  studentsError: unknown;
}

export function RegisterStudentDialog({
  open,
  onOpenChange,
  initialCycleId,
  cycleOptions,
  studentOptions,
  isLoadingCycles,
  isLoadingStudents,
  cyclesError,
  studentsError,
}: RegisterStudentDialogProps) {
  const registerStudents = useRegisterStudents();
  const [selectedCycleId, setSelectedCycleId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentQuery, setStudentQuery] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const effectiveCycleId = selectedCycleId || initialCycleId;
  const registrationsQuery = useCycleRegistrations(
    open ? effectiveCycleId || undefined : undefined,
  );

  const unregisteredStudents = useMemo(() => {
    const registeredIds = new Set(
      (registrationsQuery.data ?? []).map((reg) => reg.student.user.id),
    );
    return studentOptions.filter((option) => !registeredIds.has(option.value));
  }, [studentOptions, registrationsQuery.data]);

  const filteredStudents = useMemo(() => {
    const query = studentQuery.trim().toLowerCase();
    if (!query) return unregisteredStudents;
    return unregisteredStudents.filter((option) =>
      option.label.toLowerCase().includes(query),
    );
  }, [unregisteredStudents, studentQuery]);

  const selectedSet = useMemo(
    () => new Set(selectedStudentIds),
    [selectedStudentIds],
  );

  const hasUnselectedMatch = filteredStudents.some(
    (student) => !selectedSet.has(student.value),
  );

  const resetForm = () => {
    setSelectedCycleId("");
    setSelectedStudentIds([]);
    setStudentQuery("");
    setFieldErrors({});
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
      registerStudents.reset();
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
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId],
    );
  };

  const selectAllMatching = () => {
    clearFieldError("studentUserIds");
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      for (const student of filteredStudents) {
        next.add(student.value);
      }
      return Array.from(next);
    });
  };

  const unselectAll = () => {
    clearFieldError("studentUserIds");
    setSelectedStudentIds([]);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = batchStudentRegistrationFormSchema.safeParse({
      cycleId: effectiveCycleId,
      studentUserIds: selectedStudentIds,
    });

    if (!parsed.success) {
      setFieldErrors(extractZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    registerStudents.mutate(parsed.data, {
      onSuccess: (result) => {
        if (result.failedIds.length > 0) {
          setSelectedStudentIds(result.failedIds);
          return;
        }
        handleOpenChange(false);
      },
    });
  };

  const cannotSubmit =
    registerStudents.isPending ||
    isLoadingCycles ||
    isLoadingStudents ||
    registrationsQuery.isLoading ||
    cycleOptions.length === 0 ||
    unregisteredStudents.length === 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-none border-border-default bg-bg-surface sm:max-w-3xl">
        <DialogHeader className="border-b border-border-default pb-3">
          <DialogTitle className="text-lg font-semibold text-text-primary">
            Register Students
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          <ErrorAlert
            error={registerStudents.error}
            title="Unable to register students"
            onDismiss={() => registerStudents.reset()}
          />

          <FormField
            label="Academic cycle"
            htmlFor="registration-cycle"
            required
            error={fieldErrors.cycleId}
            hint={
              !isLoadingCycles && !cyclesError && cycleOptions.length === 0
                ? "Create an academic cycle before registering students."
                : undefined
            }
          >
            {isLoadingCycles ? (
              <FormSkeleton fields={1} />
            ) : cyclesError ? (
              <ErrorAlert
                error={cyclesError}
                title="Unable to load academic cycles"
              />
            ) : (
              <FilterSelect
                ariaLabel="Academic cycle"
                value={effectiveCycleId}
                onValueChange={(value) => {
                  setSelectedCycleId(value);
                  setSelectedStudentIds([]);
                  clearFieldError("cycleId");
                }}
                options={cycleOptions}
                placeholder="Select academic cycle"
                searchPlaceholder="Search cycles..."
                className="!w-full"
              />
            )}
          </FormField>

          <FormField
            label="Students"
            htmlFor="registration-student-search"
            required
            error={fieldErrors.studentUserIds}
            hint={
              !isLoadingStudents &&
              !studentsError &&
              !registrationsQuery.isLoading &&
              studentOptions.length === 0
                ? "No student accounts are available for registration."
                : undefined
            }
          >
            {isLoadingStudents || registrationsQuery.isLoading ? (
              <FormSkeleton fields={2} />
            ) : studentsError ? (
              <ErrorAlert
                error={studentsError}
                title="Unable to load students"
              />
            ) : registrationsQuery.error ? (
              <ErrorAlert
                error={registrationsQuery.error}
                title="Unable to load cycle registrations"
              />
            ) : (
              <div className="border border-border-default bg-bg-surface">
                <div className="flex flex-col gap-2 border-b border-border-default bg-bg-main p-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-secondary" />
                    <Input
                      id="registration-student-search"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Search students by name or ID..."
                      className="h-9 rounded-none border-border-default bg-bg-surface pl-8 text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-text-secondary">
                    <span>
                      {selectedStudentIds.length} of{" "}
                      {unregisteredStudents.length} selected
                    </span>
                    <div className="flex items-center gap-3">
                      {hasUnselectedMatch ? (
                        <button
                          type="button"
                          onClick={selectAllMatching}
                          className="cursor-pointer font-medium text-brand-hover hover:underline"
                        >
                          Select all
                        </button>
                      ) : null}
                      {selectedStudentIds.length > 0 ? (
                        <button
                          type="button"
                          onClick={unselectAll}
                          className="cursor-pointer font-medium text-text-secondary hover:text-text-primary hover:underline"
                        >
                          Unselect all
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="max-h-56 divide-y divide-border-default overflow-y-auto">
                  {filteredStudents.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-text-secondary">
                      {unregisteredStudents.length === 0
                        ? "All available students are already registered in this cycle."
                        : "No matching students found."}
                    </p>
                  ) : (
                    filteredStudents.map((student) => {
                      const isChecked = selectedSet.has(student.value);
                      return (
                        <label
                          key={student.value}
                          className={cn(
                            "flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm transition-colors",
                            isChecked
                              ? "bg-[#EAF7FE] text-text-primary"
                              : "hover:bg-bg-hover",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleStudent(student.value)}
                            className="size-4 shrink-0 cursor-pointer accent-[#48B5E8]"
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
              isLoading={registerStudents.isPending}
              loadingText="Registering..."
              disabled={cannotSubmit}
              className="h-10 bg-brand-primary px-4 text-white hover:bg-brand-hover"
            >
              {selectedStudentIds.length > 0
                ? `Register Students (${selectedStudentIds.length})`
                : "Register Students"}
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
