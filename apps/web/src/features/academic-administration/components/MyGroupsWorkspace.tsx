
"use client";

import { AdvisorApprovedTitleBlock } from "@/features/project-title-managment-examination";
import { ErrorAlert, TableSkeleton } from "@/shared/components";
import { useAcademicGroups } from "../hooks/use-academic";

export default function MyGroupsWorkspace() {
  const groups = useAcademicGroups();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#0F172A]">My Groups</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          View your project groups, members, and advisor information.
        </p>
      </div>

      {groups.isLoading ? (
        <TableSkeleton rows={4} />
      ) : groups.isError ? (
        <ErrorAlert error={groups.error} title="Unable to load your groups" />
      ) : !groups.data?.length ? (
        <div className="rounded-none border bg-white p-6 text-sm text-[#64748B]">
          No project groups are currently assigned to you.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {groups.data.map((group) => {
            const advisor = group.advisorAssignments[0]?.advisor.user;

            return (
              <article key={group.id} className="space-y-4 rounded-none border bg-white p-5">
                <div>
                  <h2 className="text-lg font-semibold">{group.name}</h2>
                  <p className="text-sm text-[#64748B]">{group.academicCycle.name}</p>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-medium">Group Members</h3>
                  <ul className="space-y-2">
                    {group.members.map((member) => (
                      <li key={member.id} className="flex items-center justify-between border-b pb-2 text-sm last:border-0">
                        <span>
                          {member.student.user.firstName} {member.student.user.lastName}
                          {member.student.user.studentId && (
                            <span className="ml-2 text-[#64748B]">
                              ({member.student.user.studentId})
                            </span>
                          )}
                        </span>
                        {member.isLeader && (
                          <span className="rounded bg-[#EAF7FE] px-2 py-1 text-xs text-[#3A5578]">
                            Leader
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t pt-3 text-sm">
                  <span className="font-medium">Advisor: </span>
                  {advisor
                    ? `${advisor.firstName} ${advisor.lastName}`
                    : "Not assigned yet"}
                </div>

                <AdvisorApprovedTitleBlock groupId={group.id} />
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
