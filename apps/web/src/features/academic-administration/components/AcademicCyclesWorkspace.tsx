
"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { USER_ROLES } from "@/constants";
import { userService } from "@/features/identity-access-mngt/users/services/user.service";
import {
  useAcademicCycles,
  useCreateCycle,
  useRegisterStudent,
} from "../hooks/use-academic";

export default function AcademicCyclesWorkspace() {
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [cycleId, setCycleId] = useState("");
  const [studentUserId, setStudentUserId] = useState("");
  const [message, setMessage] = useState("");

  const cycles = useAcademicCycles();
  const createCycle = useCreateCycle();
  const registerStudent = useRegisterStudent();

  const students = useQuery({
    queryKey: ["academic", "students"],
    queryFn: () =>
      userService.listUsers({
        page: 1,
        limit: 100,
        role: USER_ROLES.STUDENT,
      }),
  });

  async function handleCreateCycle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    try {
      await createCycle.mutateAsync({ name, startDate, endDate });
      setName("");
      setStartDate("");
      setEndDate("");
      setMessage("Academic cycle created successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create cycle.");
    }
  }

  async function handleRegistration(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    try {
      await registerStudent.mutateAsync({ studentUserId, cycleId });
      setMessage("Student registered successfully.");
      setStudentUserId("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not register student.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Academic Cycles</h1>
        <p className="mt-1 text-sm text-slate-500">
          Create academic cycles and register students for their project work.
        </p>
      </div>

      {message && (
        <div className="border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleCreateCycle} className="space-y-4 rounded-lg border bg-white p-5">
          <h2 className="font-semibold text-slate-900">Create Academic Cycle</h2>

          <label className="block text-sm">
            Cycle name
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Example: 2026/2027"
              className="mt-1 w-full rounded-md border p-2"
            />
          </label>

          <label className="block text-sm">
            Start date
            <input
              required
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-md border p-2"
            />
          </label>

          <label className="block text-sm">
            End date
            <input
              required
              type="date"
              min={startDate || undefined}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-md border p-2"
            />
          </label>

          <button
            disabled={createCycle.isPending}
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {createCycle.isPending ? "Creating..." : "Create Cycle"}
          </button>
        </form>

        <form onSubmit={handleRegistration} className="space-y-4 rounded-lg border bg-white p-5">
          <h2 className="font-semibold text-slate-900">Register Student</h2>

          <label className="block text-sm">
            Academic cycle
            <select
              required
              value={cycleId}
              onChange={(e) => setCycleId(e.target.value)}
              className="mt-1 w-full rounded-md border p-2"
            >
              <option value="">Select cycle</option>
              {cycles.data?.map((cycle) => (
                <option key={cycle.id} value={cycle.id}>{cycle.name}</option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            Student
            <select
              required
              value={studentUserId}
              onChange={(e) => setStudentUserId(e.target.value)}
              className="mt-1 w-full rounded-md border p-2"
            >
              <option value="">Select student</option>
              {students.data?.data.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.firstName} {student.lastName} ({student.studentId || student.username})
                </option>
              ))}
            </select>
          </label>

          <button
            disabled={registerStudent.isPending || !cycles.data?.length}
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {registerStudent.isPending ? "Registering..." : "Register Student"}
          </button>
        </form>
      </div>

      <section className="rounded-lg border bg-white p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Available Academic Cycles</h2>

        {cycles.isLoading ? (
          <p className="text-sm text-slate-500">Loading cycles...</p>
        ) : cycles.isError ? (
          <p className="text-sm text-red-600">Could not load academic cycles.</p>
        ) : !cycles.data?.length ? (
          <p className="text-sm text-slate-500">No academic cycles created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Start date</th>
                  <th className="p-3">End date</th>
                </tr>
              </thead>
              <tbody>
                {cycles.data.map((cycle) => (
                  <tr key={cycle.id} className="border-b last:border-0">
                    <td className="p-3 font-medium">{cycle.name}</td>
                    <td className="p-3">{new Date(cycle.startDate).toLocaleDateString()}</td>
                    <td className="p-3">{new Date(cycle.endDate).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
