
"use client";

import { AdvisorApprovedTitleBlock } from "@/features/project-title-managment-examination";
import { useAcademicGroups } from "../hooks/use-academic";

export default function MyGroupsWorkspace() {
  const groups = useAcademicGroups();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Groups</h1>
        <p className="mt-1 text-sm text-slate-500">
          View your project groups, members, and advisor information.
        </p>
      </div>

      {groups.isLoading ? (
        <p className="text-sm text-slate-500">Loading your groups...</p>
      ) : groups.isError ? (
        <p className="text-sm text-red-600">Could not load your groups.</p>
      ) : !groups.data?.length ? (
        <div className="rounded-lg border bg-white p-6 text-sm text-slate-500">
          No project groups are currently assigned to you.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {groups.data.map((group) => {
            const advisor = group.advisorAssignments[0]?.advisor.user;

            return (
              <article key={group.id} className="space-y-4 rounded-lg border bg-white p-5">
                <div>
                  <h2 className="text-lg font-semibold">{group.name}</h2>
                  <p className="text-sm text-slate-500">{group.academicCycle.name}</p>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-medium">Group Members</h3>
                  <ul className="space-y-2">
                    {group.members.map((member) => (
                      <li key={member.id} className="flex items-center justify-between border-b pb-2 text-sm last:border-0">
                        <span>
                          {member.student.user.firstName} {member.student.user.lastName}
                          {member.student.user.studentId && (
                            <span className="ml-2 text-slate-500">
                              ({member.student.user.studentId})
                            </span>
                          )}
                        </span>
                        {member.isLeader && (
                          <span className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">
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
