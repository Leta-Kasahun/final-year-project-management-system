import type { ProjectGroup } from "../types";

export function GroupOverviewCard({ group }: { group: ProjectGroup }) {
  const advisor = group.advisorAssignments[0]?.advisor.user;

  return (
    <article className="space-y-3 rounded-none border bg-white p-5">
      <div className="flex items-start justify-between gap-3">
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
        <p className="text-sm font-medium">Group members</p>
        <ul className="mt-2 space-y-1 text-sm text-[#334155]">
          {group.members.map((member) => (
            <li key={member.id}>
              {member.student.user.firstName} {member.student.user.lastName}
              {member.student.user.studentId
                ? ` (${member.student.user.studentId})`
                : ""}
              {member.isLeader ? " (Leader)" : ""}
            </li>
          ))}
        </ul>
      </div>

      <p className="border-t pt-3 text-sm text-[#334155]">
        Advisor:{" "}
        {advisor
          ? `${advisor.firstName} ${advisor.lastName}`
          : "Not assigned"}
      </p>
    </article>
  );
}
