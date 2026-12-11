
"use client";

import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { USER_ROLES } from "@/constants";
import { useUsers } from "@/features/identity-access-mngt/users/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { academicService } from "../services/academic.service";
import {
  useAcademicCycles,
  useAcademicGroups,
  useCreateGroup,
} from "../hooks/use-academic";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  FormSkeleton,
  LoadingButton,
  TableSkeleton,
} from "@/shared/components";
import { notify } from "@/shared/utils";
import { createGroupFormSchema } from "../schemas";
import { GroupOverviewCard } from "./GroupOverviewCard";

type Section = "create" | "manage" | "overview";

export default function AcademicGroupsWorkspace() {
  const [activeSection, setActiveSection] = useState<Section>("create");
  const [cycleId, setCycleId] = useState("");
  const [groupName, setGroupName] = useState("");
  const [studentIds, setStudentIds] = useState<string[]>([]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedAdvisor, setSelectedAdvisor] = useState("");
  const [error, setError] = useState<unknown | null>(null);
  const [groupErrors, setGroupErrors] = useState<
    Record<string, unknown | null>
  >({});

  const client = useQueryClient();

  const cycles = useAcademicCycles();
  const groups = useAcademicGroups(cycleId || undefined);
  const createGroup = useCreateGroup();

  const students = useUsers({
    page: 1,
    limit: 100,
    role: USER_ROLES.STUDENT,
  });

  const advisors = useUsers({
    page: 1,
    limit: 100,
    role: USER_ROLES.ADVISOR,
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

  const advisorOptions =
    advisors.data?.data.map((advisor) => ({
      value: advisor.id,
      label: `${advisor.firstName} ${advisor.lastName}`,
    })) ?? [];

  async function refreshGroups() {
    await client.invalidateQueries({
      queryKey: ["academic", "groups"],
    });
  }

  async function handleCreateGroup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const validation = createGroupFormSchema.safeParse({
      name: groupName,
      cycleId,
      studentUserIds: studentIds,
    });

    if (!validation.success) {
      setError(new Error(validation.error.issues[0]?.message ?? "Invalid group information."));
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

  async function performAction(
    groupId: string,
    action: () => Promise<unknown>,
    successMessage: string,
  ): Promise<boolean> {
    setGroupErrors((current) => ({
      ...current,
      [groupId]: null,
    }));

    try {
      await action();
      await refreshGroups();
      notify.success(successMessage);
      return true;
    } catch (err) {
      notify.error(err);
      setGroupErrors((current) => ({
        ...current,
        [groupId]: err,
      }));
      return false;
    }
  }

  const sections = [
    { id: "create" as const, label: "Create Project Group" },
    { id: "manage" as const, label: "Manage Project Groups" },
    { id: "overview" as const, label: "Group Overview" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">
          Project Groups
        </h1>

        <p className="mt-1 text-sm text-[#64748B]">
          Create groups, manage members, choose leaders, and assign advisors.
        </p>
      </div>

      {/* SECTION NAVIGATION */}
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

      {/* CREATE PROJECT GROUP */}
      {activeSection === "create" && (
        <section className="max-w-2xl space-y-5 rounded-none border bg-white p-5">
          <div>
            <h2 className="font-semibold text-[#0F172A]">
              Create Project Group
            </h2>

            <p className="mt-1 text-sm text-[#64748B]">
              Select an academic cycle and add 3â€“5 registered students.
            </p>
          </div>

          <form
            onSubmit={handleCreateGroup}
            noValidate
            className="space-y-4"
          >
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
                onChange={(e) => setGroupName(e.target.value)}
                maxLength={100}
                placeholder="Example: Software Engineering Group 1"
                className="w-full"
              />
            </FormField>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">
                Select students (3â€“5 required)
              </legend>

              <div className="max-h-60 space-y-2 overflow-y-auto rounded-none border p-3">
                {students.isLoading ? (
                  <FormSkeleton fields={1} />
                ) : students.isError ? (
                  <ErrorAlert error={students.error} />
                ) : !studentOptions.length ? (
                  <p className="text-sm text-[#64748B]">
                    No students found.
                  </p>
                ) : (
                  students.data?.data.map((student) => (
                    <label
                      key={student.id}
                      className="flex cursor-pointer items-center gap-3 rounded-none p-2 hover:bg-[#F2F2F2]"
                    >
                      <Input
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
                              : current.filter((id) => id !== student.id),
                          );
                        }}
                        className="h-4 w-4"
                      />

                      <span className="text-sm">
                        {student.firstName} {student.lastName} â€”{" "}
                        {student.studentId || student.username}
                      </span>
                    </label>
                  ))
                )}
              </div>

              <p className="text-xs text-[#64748B]">
                Selected: {studentIds.length} / 5. Every student must already
                be registered in this academic cycle.
              </p>
            </fieldset>

            {/* CREATE GROUP ERROR */}
            <ErrorAlert
              error={error}
              onDismiss={() => setError(null)}
            />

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
      )}

      {/* MANAGE PROJECT GROUPS */}
      {activeSection === "manage" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-[#0F172A]">
                Manage Project Groups
              </h2>

              <p className="text-sm text-[#64748B]">
                Manage group members, leaders, and advisor assignments.
              </p>
            </div>

            <div className="w-full sm:w-64">
              <FilterSelect
                value={cycleId}
                onValueChange={setCycleId}
                options={[
                  { value: "", label: "All academic cycles" },
                  ...cycleOptions,
                ]}
                placeholder="All academic cycles"
                searchPlaceholder="Search cycles..."
                className="!w-full"
              />
            </div>
          </div>

          {groups.isLoading ? (
            <TableSkeleton rows={4} />
          ) : groups.isError ? (
            <ErrorAlert error={groups.error} />
          ) : !groups.data?.length ? (
            <div className="rounded-none border bg-white p-6 text-sm text-[#64748B]">
              No project groups found.
            </div>
          ) : (
            groups.data.map((group) => {
              const currentAdvisor = group.advisorAssignments[0]?.advisor.user;

              return (
                <article
                  key={group.id}
                  className="space-y-4 rounded-none border bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[#0F172A]">
                        {group.name}
                      </h3>

                      <p className="text-sm text-[#64748B]">
                        {group.academicCycle.name}
                      </p>
                    </div>

                    <span className="rounded-none bg-[#F2F2F2] px-3 py-1 text-xs">
                      {group.members.length} / 5 members
                    </span>
                  </div>

                  {/* GROUP MEMBERS */}
                  <div>
                    <h4 className="mb-2 text-sm font-medium">Members</h4>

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

                            <span className="ml-2 text-[#64748B]">
                              {member.student.user.studentId
                                ? `(${member.student.user.studentId})`
                                : ""}
                            </span>

                            {member.isLeader && (
                              <span className="ml-2 rounded bg-[#EAF7FE] px-2 py-1 text-xs text-[#3A5578]">
                                Leader
                              </span>
                            )}
                          </div>

                          <div className="flex gap-2">
                            {!member.isLeader && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  performAction(
                                    group.id,
                                    () =>
                                      academicService.setLeader(
                                        group.id,
                                        member.id,
                                      ),
                                    "Group leader updated.",
                                  )
                                }
                              >
                                Make leader
                              </Button>
                            )}

                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={group.members.length <= 3}
                              onClick={() =>
                                performAction(
                                  group.id,
                                  () =>
                                    academicService.removeMember(member.id),
                                  "Member removed.",
                                )
                              }
                              title={
                                group.members.length <= 3
                                  ? "A group must have at least 3 members."
                                  : "Remove this member"
                              }
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ADD MEMBER AND ASSIGN ADVISOR */}
                  <div className="grid gap-4 border-t pt-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <FormField label="Add student" htmlFor="add-student">
                        {students.isError ? (
                          <ErrorAlert error={students.error} />
                        ) : (
                          <FilterSelect
                            value={selectedStudent}
                            onValueChange={setSelectedStudent}
                            options={studentOptions}
                            placeholder="Select student"
                            searchPlaceholder="Search students..."
                            className="!w-full"
                          />
                        )}
                      </FormField>

                      <Button
                        type="button"
                        variant="outline"
                        disabled={
                          !selectedStudent || group.members.length >= 5
                        }
                        onClick={async () => {
                          const succeeded = await performAction(
                            group.id,
                            () =>
                              academicService.addMember(
                                group.id,
                                selectedStudent,
                              ),
                            "Student added to group.",
                          );

                          if (succeeded) setSelectedStudent("");
                        }}
                      >
                        Add Member
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <FormField
                        label={`Advisor â€” ${
                          currentAdvisor
                            ? `${currentAdvisor.firstName} ${currentAdvisor.lastName}`
                            : "Not assigned"
                        }`}
                        htmlFor="select-advisor"
                      >
                        {advisors.isError ? (
                          <ErrorAlert error={advisors.error} />
                        ) : (
                          <FilterSelect
                            value={selectedAdvisor}
                            onValueChange={setSelectedAdvisor}
                            options={advisorOptions}
                            placeholder="Select advisor"
                            searchPlaceholder="Search advisors..."
                            className="!w-full"
                          />
                        )}
                      </FormField>

                      <Button
                        type="button"
                        variant="outline"
                        disabled={!selectedAdvisor}
                        onClick={async () => {
                          const succeeded = await performAction(
                            group.id,
                            () =>
                              academicService.assignAdvisor(
                                group.id,
                                selectedAdvisor,
                              ),
                            "Advisor assigned successfully.",
                          );

                          if (succeeded) setSelectedAdvisor("");
                        }}
                      >
                        Assign / Reassign Advisor
                      </Button>
                    </div>
                  </div>

                  {/* THIS GROUP'S ERROR MESSAGE */}
                  <ErrorAlert
                    error={groupErrors[group.id]}
                    onDismiss={() =>
                      setGroupErrors((current) => ({
                        ...current,
                        [group.id]: null,
                      }))
                    }
                  />
                </article>
              );
            })
          )}
        </section>
      )}

      {/* GROUP OVERVIEW */}
      {activeSection === "overview" && (
        <section className="space-y-4">
          <div>
            <h2 className="font-semibold text-[#0F172A]">Group Overview</h2>

            <p className="text-sm text-[#64748B]">
              View project groups and their academic cycles.
            </p>
          </div>

          <div className="max-w-sm">
            <FilterSelect
              value={cycleId}
              onValueChange={setCycleId}
              options={[
                { value: "", label: "All academic cycles" },
                ...cycleOptions,
              ]}
              placeholder="All academic cycles"
              searchPlaceholder="Search cycles..."
              className="!w-full"
            />
          </div>

          {groups.isLoading ? (
            <TableSkeleton rows={4} />
          ) : groups.isError ? (
            <ErrorAlert error={groups.error} />
          ) : !groups.data?.length ? (
            <div className="rounded-none border bg-white p-6 text-sm text-[#64748B]">
              No project groups found.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {groups.data.map((group) => (
                <GroupOverviewCard key={group.id} group={group} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
