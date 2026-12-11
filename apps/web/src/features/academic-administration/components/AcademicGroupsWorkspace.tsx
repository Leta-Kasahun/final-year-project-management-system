
"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { USER_ROLES } from "@/constants";
import { userService } from "@/features/identity-access-mngt/users/services/user.service";
import { academicService } from "../services/academic.service";
import {
  useAcademicCycles,
  useAcademicGroups,
  useCreateGroup,
} from "../hooks/use-academic";

export default function AcademicGroupsWorkspace() {
  const [cycleId, setCycleId] = useState("");
  const [groupName, setGroupName] = useState("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedAdvisor, setSelectedAdvisor] = useState("");
  const [message, setMessage] = useState("");

  const client = useQueryClient();

  const cycles = useAcademicCycles();
  const groups = useAcademicGroups(cycleId || undefined);
  const createGroup = useCreateGroup();

  const students = useQuery({
    queryKey: ["academic", "students"],
    queryFn: () =>
      userService.listUsers({
        page: 1,
        limit: 100,
        role: USER_ROLES.STUDENT,
      }),
  });

  const advisors = useQuery({
    queryKey: ["academic", "advisors"],
    queryFn: () =>
      userService.listUsers({
        page: 1,
        limit: 100,
        role: USER_ROLES.ADVISOR,
      }),
  });

  async function refreshGroups() {
    await client.invalidateQueries({
      queryKey: ["academic", "groups"],
    });
  }

  async function handleCreateGroup(
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();
    setMessage("");

    if (!cycleId) {
      setMessage("Please select an academic cycle.");
      return;
    }

    if (!groupName.trim()) {
      setMessage("Please enter a group name.");
      return;
    }

    if (studentIds.length < 3 || studentIds.length > 5) {
      setMessage("A group must contain between 3 and 5 students.");
      return;
    }

    try {
      await createGroup.mutateAsync({
        name: groupName.trim(),
        cycleId,
        studentUserIds: studentIds,
      });

      setGroupName("");
      setStudentIds([]);

      await refreshGroups();

      setMessage("Project group created successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not create group.",
      );
    }
  }

  async function performAction(
    action: () => Promise<unknown>,
    success: string,
  ) {
    setMessage("");

    try {
      await action();
      await refreshGroups();
      setMessage(success);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The operation failed.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Project Groups
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Create groups, manage members, choose leaders, and assign advisors.
        </p>
      </div>

      {message && (
        <div
          className="border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
          role="status"
        >
          {message}
        </div>
      )}

      {/* CREATE PROJECT GROUP */}
      <section className="rounded-lg border bg-white p-5">
        <h2 className="mb-4 font-semibold">
          Create Project Group
        </h2>

        <form onSubmit={handleCreateGroup} className="space-y-4">
          {/* ACADEMIC CYCLE */}
          <label className="block text-sm">
            Academic cycle

            <select
              required
              value={cycleId}
              onChange={(e) => {
                setCycleId(e.target.value);
                setStudentIds([]);
              }}
              className="mt-1 w-full rounded-md border p-2"
            >
              <option value="">Select cycle</option>

              {cycles.data?.map((cycle) => (
                <option key={cycle.id} value={cycle.id}>
                  {cycle.name}
                </option>
              ))}
            </select>
          </label>

          {/* GROUP NAME */}
          <label className="block text-sm">
            Group name

            <input
              required
              minLength={2}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Example: Group 01"
              className="mt-1 w-full rounded-md border p-2"
            />
          </label>

          {/* STUDENT CHECKBOXES */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">
              Select students (3–5 required)
            </label>

            <div className="max-h-52 space-y-2 overflow-y-auto rounded-md border p-3">
              {students.isLoading ? (
                <p className="text-sm text-slate-500">
                  Loading students...
                </p>
              ) : students.isError ? (
                <p className="text-sm text-red-600">
                  Could not load students.
                </p>
              ) : !students.data?.data.length ? (
                <p className="text-sm text-slate-500">
                  No students found.
                </p>
              ) : (
                students.data.data.map((student) => (
                  <label
                    key={student.id}
                    className="flex cursor-pointer items-center gap-3 rounded p-2 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={studentIds.includes(student.id)}
                      disabled={
                        !studentIds.includes(student.id) &&
                        studentIds.length >= 5
                      }
                      onChange={(e) => {
                        setStudentIds((current) =>
                          e.target.checked
                            ? [...current, student.id]
                            : current.filter(
                                (id) => id !== student.id,
                              ),
                        );
                      }}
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

            <p className="text-xs text-slate-500">
              Selected: {studentIds.length} / 5. Every student must
              already be registered in this cycle.
            </p>
          </div>

          {/* CREATE BUTTON */}
          <button
            type="submit"
            disabled={
              createGroup.isPending ||
              studentIds.length < 3 ||
              studentIds.length > 5 ||
              !cycleId ||
              groupName.trim().length < 2
            }
            className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {createGroup.isPending
              ? "Creating..."
              : "Create Group"}
          </button>
        </form>
      </section>

      {/* EXISTING PROJECT GROUPS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900">
            Project Groups
          </h2>

          <select
            value={cycleId}
            onChange={(e) => {
              setCycleId(e.target.value);
              setStudentIds([]);
            }}
            className="rounded-md border bg-white p-2 text-sm"
          >
            <option value="">All academic cycles</option>

            {cycles.data?.map((cycle) => (
              <option key={cycle.id} value={cycle.id}>
                {cycle.name}
              </option>
            ))}
          </select>
        </div>

        {groups.isLoading ? (
          <p className="text-sm text-slate-500">
            Loading groups...
          </p>
        ) : groups.isError ? (
          <p className="text-sm text-red-600">
            Could not load project groups.
          </p>
        ) : !groups.data?.length ? (
          <div className="rounded-lg border bg-white p-6 text-sm text-slate-500">
            No project groups found.
          </div>
        ) : (
          groups.data.map((group) => {
            const currentAdvisor =
              group.advisorAssignments[0]?.advisor.user;

            return (
              <article
                key={group.id}
                className="space-y-4 rounded-lg border bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {group.name}
                    </h3>

                    <p className="text-sm text-slate-500">
                      {group.academicCycle.name}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">
                    {group.members.length} / 5 members
                  </span>
                </div>

                {/* GROUP MEMBERS */}
                <div>
                  <h4 className="mb-2 text-sm font-medium">
                    Members
                  </h4>

                  <div className="space-y-2">
                    {group.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b py-2 last:border-0"
                      >
                        <div className="text-sm">
                          <span className="font-medium">
                            {member.student.user.firstName}{" "}
                            {member.student.user.lastName}
                          </span>

                          <span className="ml-2 text-slate-500">
                            {member.student.user.studentId || ""}
                          </span>

                          {member.isLeader && (
                            <span className="ml-2 rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">
                              Leader
                            </span>
                          )}
                        </div>

                        <div className="flex gap-2">
                          {!member.isLeader && (
                            <button
                              type="button"
                              onClick={() =>
                                performAction(
                                  () =>
                                    academicService.setLeader(
                                      group.id,
                                      member.id,
                                    ),
                                  "Group leader updated.",
                                )
                              }
                              className="text-xs font-medium text-sky-700 hover:underline"
                            >
                              Make leader
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={group.members.length <= 3}
                            onClick={() =>
                              performAction(
                                () =>
                                  academicService.removeMember(
                                    member.id,
                                  ),
                                "Member removed.",
                              )
                            }
                            className="text-xs font-medium text-red-600 hover:underline disabled:opacity-40"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ADD MEMBER AND ASSIGN ADVISOR */}
                <div className="grid gap-3 border-t pt-4 md:grid-cols-2">
                  {/* ADD STUDENT */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">
                      Add student
                    </label>

                    <select
                      value={selectedStudent}
                      onChange={(e) =>
                        setSelectedStudent(e.target.value)
                      }
                      className="w-full rounded-md border p-2 text-sm"
                    >
                      <option value="">Select student</option>

                      {students.data?.data.map((student) => (
                        <option
                          key={student.id}
                          value={student.id}
                        >
                          {student.firstName} {student.lastName} (
                          {student.studentId || student.username})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={
                        !selectedStudent ||
                        group.members.length >= 5
                      }
                      onClick={() =>
                        performAction(
                          () =>
                            academicService.addMember(
                              group.id,
                              selectedStudent,
                            ),
                          "Student added to group.",
                        ).then(() => setSelectedStudent(""))
                      }
                      className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
                    >
                      Add Member
                    </button>
                  </div>

                  {/* ASSIGN ADVISOR */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">
                      Advisor{" "}
                      {currentAdvisor
                        ? `— ${currentAdvisor.firstName} ${currentAdvisor.lastName}`
                        : "— Not assigned"}
                    </label>

                    <select
                      value={selectedAdvisor}
                      onChange={(e) =>
                        setSelectedAdvisor(e.target.value)
                      }
                      className="w-full rounded-md border p-2 text-sm"
                    >
                      <option value="">Select advisor</option>

                      {advisors.data?.data.map((advisor) => (
                        <option
                          key={advisor.id}
                          value={advisor.id}
                        >
                          {advisor.firstName} {advisor.lastName}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={!selectedAdvisor}
                      onClick={() =>
                        performAction(
                          () =>
                            academicService.assignAdvisor(
                              group.id,
                              selectedAdvisor,
                            ),
                          "Advisor assigned successfully.",
                        ).then(() => setSelectedAdvisor(""))
                      }
                      className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
                    >
                      Assign / Reassign Advisor
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
