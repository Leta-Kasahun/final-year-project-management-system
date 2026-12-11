
"use client";

import { useState, type FormEvent } from "react";
import { USER_ROLES } from "@/constants";
import { useUsers } from "@/features/identity-access-mngt/users/hooks";
import {
  useAcademicCycles,
  useCreateCycle,
  useRegisterStudent,
} from "../hooks/use-academic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  FormSkeleton,
  LoadingButton,
  TableSkeleton,
} from "@/shared/components";
import { createCycleFormSchema, studentRegistrationFormSchema } from "../schemas";

type Section = "create" | "register" | "available";

function getNextDate(date: string) {
  const nextDate = new Date(`${date}T00:00:00`);
  nextDate.setDate(nextDate.getDate() + 1);

  const year = nextDate.getFullYear();
  const month = String(nextDate.getMonth() + 1).padStart(2, "0");
  const day = String(nextDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString();
}

export default function AcademicCyclesWorkspace() {
  const [activeSection, setActiveSection] = useState<Section>("create");
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [cycleId, setCycleId] = useState("");
  const [studentUserId, setStudentUserId] = useState("");
  const [error, setError] = useState<unknown | null>(null);

  const cycles = useAcademicCycles();
  const createCycle = useCreateCycle();
  const registerStudent = useRegisterStudent();

  const students = useUsers({
  page: 1,
  limit: 100,
  role: USER_ROLES.STUDENT,
});

  const cycleOptions =
    cycles.data?.map((cycle) => ({
      value: cycle.id,
      label: cycle.name,
    })) ?? [];

  const studentOptions =
    students.data?.data.map((student) => ({
      value: student.id,
      label: `${student.firstName} ${student.lastName} (${student.studentId || student.username})`,
    })) ?? [];

  async function handleCreateCycle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const validation = createCycleFormSchema.safeParse({
      name,
      startDate,
      endDate,
    });

    if (!validation.success) {
      setError(new Error(validation.error.issues[0]?.message ?? "Invalid cycle information."));
      return;
    }

    try {
      await createCycle.mutateAsync({
        name: validation.data.name,
        startDate: validation.data.startDate,
        endDate: validation.data.endDate,
      });

      setName("");
      setStartDate("");
      setEndDate("");
      setError(null);

    } catch (err) {
      setError(err);
    }
  }

  async function handleRegistration(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const validation = studentRegistrationFormSchema.safeParse({
      cycleId,
      studentUserId,
    });

    if (!validation.success) {
      setError(new Error(validation.error.issues[0]?.message ?? "Invalid registration."));
      return;
    }

    try {
      await registerStudent.mutateAsync(validation.data);

      setStudentUserId("");
      setError(null);

    } catch (err) {
      setError(err);
    }
  }

  const sections = [
    { id: "create" as const, label: "Create Academic Cycle" },
    { id: "register" as const, label: "Register Student" },
    { id: "available" as const, label: "Available Academic Cycles" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Academic Cycles
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Manage academic cycles and student registrations.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 border-b border-[#E2E8F0] pb-4">
        {sections.map((section) => (
          <Button
            key={section.id}
            type="button"
            variant={activeSection === section.id ? "default" : "outline"}
            onClick={() => {
              setActiveSection(section.id);
              setError(null);
            }}
          >
            {section.label}
          </Button>
        ))}
      </div>

      {activeSection === "create" && (
        <section className="max-w-2xl rounded-none border bg-white p-5">
          <h2 className="mb-4 font-semibold text-[#0F172A]">
            Create Academic Cycle
          </h2>

          <form
            onSubmit={handleCreateCycle}
            noValidate
            className="space-y-4"
          >
            <FormField label="Cycle name" htmlFor="cycle-name" required>
              <Input
                id="cycle-name"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Example: 2026/2027"
                className="w-full rounded-none"
              />
            </FormField>

            <FormField label="Start date" htmlFor="cycle-start-date" required>
              <Input
                id="cycle-start-date"
                required
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);

                  if (endDate && endDate <= e.target.value) {
                    setEndDate("");
                  }
                }}
                className="w-full rounded-none"
              />
            </FormField>

            <FormField label="End date" htmlFor="cycle-end-date" required>
              <Input
                id="cycle-end-date"
                required
                type="date"
                min={startDate ? getNextDate(startDate) : undefined}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-none"
              />
            </FormField>

            <LoadingButton
              type="submit"
              isLoading={createCycle.isPending}
              loadingText="Creating..."
            >
              Create Cycle
            </LoadingButton>

            <ErrorAlert
              error={error}
              title="Unable to create academic cycle"
              onDismiss={() => setError(null)}
            />
          </form>
        </section>
      )}

      {activeSection === "register" && (
        <section className="max-w-2xl rounded-none border bg-white p-5">
          <h2 className="mb-4 font-semibold text-[#0F172A]">
            Register Student
          </h2>

          <form
            onSubmit={handleRegistration}
            noValidate
            className="space-y-4"
          >
            <FormField label="Academic cycle" htmlFor="registration-cycle" required>
              {cycles.isLoading ? (
                <FormSkeleton fields={2} />
              ) : cycles.isError ? (
                <ErrorAlert
                  error={cycles.error}
                  title="Unable to load academic cycles"
                />
              ) : (
                <FilterSelect
                  value={cycleId}
                  onValueChange={setCycleId}
                  options={cycleOptions}
                  placeholder="Select academic cycle"
                  searchPlaceholder="Search cycles..."
                  className="!w-full"
                />
              )}

              {cycles.data?.length === 0 && (
                <p className="mt-1 text-sm text-[#3A5578]">
                  Create an academic cycle before registering students.
                </p>
              )}
            </FormField>

            <FormField label="Student" htmlFor="registration-student" required>
              {students.isLoading ? (
                <FormSkeleton fields={1} />
              ) : students.isError ? (
                <ErrorAlert
                  error={students.error}
                  title="Unable to load students"
                />
              ) : (
                <FilterSelect
                  value={studentUserId}
                  onValueChange={setStudentUserId}
                  options={studentOptions}
                  placeholder="Select student"
                  searchPlaceholder="Search students..."
                  className="!w-full"
                />
              )}

              {students.data?.data.length === 0 && (
                <p className="mt-1 text-sm text-[#3A5578]">
                  No students are available for registration.
                </p>
              )}
            </FormField>

            <LoadingButton
              type="submit"
              isLoading={registerStudent.isPending}
              loadingText="Registering..."
              disabled={
                registerStudent.isPending ||
                !cycleOptions.length ||
                students.isLoading ||
                !studentOptions.length
              }
            >
              Register Student
            </LoadingButton>

            <ErrorAlert
              error={error}
              title="Unable to register student"
              onDismiss={() => setError(null)}
            />
          </form>
        </section>
      )}

      {activeSection === "available" && (
        <section className="rounded-none border bg-white p-5">
          <h2 className="mb-4 font-semibold text-[#0F172A]">
            Available Academic Cycles
          </h2>

          {cycles.isLoading ? (
            <TableSkeleton rows={5} />
          ) : cycles.isError ? (
            <ErrorAlert error={cycles.error} />
          ) : !cycles.data?.length ? (
            <p className="text-sm text-[#64748B]">
              No academic cycles created yet.
            </p>
          ) : (
            <Table>
                <TableHeader className="bg-[#F2F2F2] text-[#334155]">
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Start date</TableHead>
                    <TableHead>End date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cycles.data.map((cycle) => (
                    <TableRow key={cycle.id}>
                      <TableCell className="font-medium">{cycle.name}</TableCell>
                      <TableCell>{formatDate(cycle.startDate)}</TableCell>
                      <TableCell>{formatDate(cycle.endDate)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
          )}
        </section>
      )}
    </div>
  );
}
