"use client";

import { useState, type FormEvent } from "react";
import { USER_ROLES } from "@/constants";
import { useUsers } from "@/features/identity-access-mngt/users/hooks";
import { Input } from "@/components/ui/input";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  FormSkeleton,
  LoadingButton,
} from "@/shared/components";
import { createGroupFormSchema } from "../schemas";
import {
  useAcademicCycles,
  useCreateGroup,
} from "../hooks/use-academic";

export function CreateProjectGroupSection() {
  const [cycleId, setCycleId] = useState("");
  const [groupName, setGroupName] = useState("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [error, setError] = useState<unknown | null>(null);

  const cycles = useAcademicCycles();
  const createGroup = useCreateGroup();
  const students = useUsers({
    page: 1,
    limit: 100,
    role: USER_ROLES.STUDENT,
  });

  const cycleOptions =
    cycles.data?.map((cycle) => ({ value: cycle.id, label: cycle.name })) ?? [];
  const studentOptions =
    students.data?.data.map((student) => ({
      value: student.id,
      label: `${student.firstName} ${student.lastName} (${student.studentId || student.username})`,
    })) ?? [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const validation = createGroupFormSchema.safeParse({
      name: groupName,
      cycleId,
      studentUserIds: studentIds,
    });
    if (!validation.success) {
      setError(
        new Error(
          validation.error.issues[0]?.message ?? "Invalid group information.",
        ),
      );
      return;
    }

    try {
      await createGroup.mutateAsync(validation.data);
      setGroupName("");
      setStudentIds([]);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <section className="max-w-2xl space-y-5 rounded-none border bg-white p-5">
      <div>
        <h2 className="font-semibold text-[#0F172A]">Create Project Group</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Select an academic cycle and add 3–5 registered students.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label="Academic cycle" htmlFor="cycle-select" required>
          {cycles.isLoading ? (
            <FormSkeleton fields={1} />
          ) : cycles.isError ? (
            <ErrorAlert error={cycles.error} />
          ) : (
            <FilterSelect
              value={cycleId}
              onValueChange={(value) => {
                setCycleId(value);
                setStudentIds([]);
              }}
              options={cycleOptions}
              placeholder="Select academic cycle"
              searchPlaceholder="Search academic cycles..."
              className="!w-full"
            />
          )}
        </FormField>

        <FormField
          label="Group name"
          htmlFor="group-name"
          required
          hint="Enter a name with at least 2 characters."
        >
          <Input
            id="group-name"
            value={groupName}
            onChange={(event) => setGroupName(event.target.value)}
            maxLength={100}
            placeholder="Example: Software Engineering Group 1"
            className="w-full"
          />
        </FormField>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">
            Select students (3–5 required)
          </legend>
          <div className="max-h-60 space-y-2 overflow-y-auto rounded-none border p-3">
            {students.isLoading ? (
              <FormSkeleton fields={1} />
            ) : students.isError ? (
              <ErrorAlert error={students.error} />
            ) : !studentOptions.length ? (
              <p className="text-sm text-[#64748B]">No students found.</p>
            ) : (
              students.data?.data.map((student) => (
                <label
                  key={student.id}
                  className="flex cursor-pointer items-center gap-3 rounded-none p-2 hover:bg-[#F2F2F2]"
                >
                  <Input
                    type="checkbox"
                    checked={studentIds.includes(student.id)}
                    disabled={!studentIds.includes(student.id) && studentIds.length >= 5}
                    onChange={(event) =>
                      setStudentIds((current) =>
                        event.target.checked
                          ? [...current, student.id]
                          : current.filter((id) => id !== student.id),
                      )
                    }
                    className="h-4 w-4"
                  />
                  <span className="text-sm">
                    {student.firstName} {student.lastName} —{" "}
                    {student.studentId || student.username}
                  </span>
                </label>
              ))
            )}
          </div>
          <p className="text-xs text-[#64748B]">
            Selected: {studentIds.length} / 5. Every student must already be
            registered in this academic cycle.
          </p>
        </fieldset>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />
        <LoadingButton
          type="submit"
          isLoading={createGroup.isPending}
          loadingText="Creating..."
          disabled={
            studentIds.length < 3 ||
            studentIds.length > 5 ||
            !cycleId ||
            groupName.trim().length < 2
          }
        >
          Create Group
        </LoadingButton>
      </form>
    </section>
  );
}
