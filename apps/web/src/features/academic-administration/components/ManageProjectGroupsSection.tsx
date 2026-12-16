"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { USER_ROLES } from "@/constants";
import { useUsers } from "@/features/identity-access-mngt/users/hooks";
import { Button } from "@/components/ui/button";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  TableSkeleton,
} from "@/shared/components";
import { notify } from "@/shared/utils";
import { academicService } from "../services/academic.service";
import {
  useAcademicCycles,
  useAcademicGroups,
} from "../hooks/use-academic";

export function ManageProjectGroupsSection() {
  const [cycleId, setCycleId] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedAdvisor, setSelectedAdvisor] = useState("");
  const [groupErrors, setGroupErrors] = useState<Record<string, unknown | null>>({});
  const client = useQueryClient();

  const cycles = useAcademicCycles();
  const groups = useAcademicGroups(cycleId || undefined);
  const students = useUsers({ page: 1, limit: 100, role: USER_ROLES.STUDENT });
  const advisors = useUsers({ page: 1, limit: 100, role: USER_ROLES.ADVISOR });

  const cycleOptions =
    cycles.data?.map((cycle) => ({ value: cycle.id, label: cycle.name })) ?? [];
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

  async function performAction(
    groupId: string,
    action: () => Promise<unknown>,
    successMessage: string,
  ) {
    setGroupErrors((current) => ({ ...current, [groupId]: null }));
    try {
      await action();
      await client.invalidateQueries({ queryKey: ["academic", "groups"] });
      notify.success(successMessage);
      return true;
    } catch (error) {
      notify.error(error);
      setGroupErrors((current) => ({ ...current, [groupId]: error }));
      return false;
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[#0F172A]">Manage Project Groups</h2>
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
                  <h3 className="font-semibold text-[#0F172A]">{group.name}</h3>
                  <p className="text-sm text-[#64748B]">
                    {group.academicCycle.name}
                  </p>
                </div>
                <span className="rounded-none bg-[#F2F2F2] px-3 py-1 text-xs">
                  {group.members.length} / 5 members
                </span>
              </div>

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
                        {member.student.user.studentId ? (
                          <span className="ml-2 text-[#64748B]">
                            ({member.student.user.studentId})
                          </span>
                        ) : null}
                        {member.isLeader ? (
                          <span className="ml-2 rounded bg-[#EAF7FE] px-2 py-1 text-xs text-[#3A5578]">
                            Leader
                          </span>
                        ) : null}
                      </div>
                      <div className="flex gap-2">
                        {!member.isLeader ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              performAction(
                                group.id,
                                () => academicService.setLeader(group.id, member.id),
                                "Group leader updated.",
                              )
                            }
                          >
                            Make leader
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={group.members.length <= 3}
                          onClick={() =>
                            performAction(
                              group.id,
                              () => academicService.removeMember(member.id),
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
                    disabled={!selectedStudent || group.members.length >= 5}
                    onClick={async () => {
                      const succeeded = await performAction(
                        group.id,
                        () => academicService.addMember(group.id, selectedStudent),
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
                    label={`Advisor — ${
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
  );
}
