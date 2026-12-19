import type { GroupMember, ProjectGroup } from "../types";

export type AdvisorFilter = "ALL" | "ASSIGNED" | "UNASSIGNED";
export type GroupSortField = "name" | "cycle" | "members" | "createdAt";
export type SortOrder = "asc" | "desc";

export interface GroupFilterSortOptions {
  search: string;
  cycleId: string;
  advisorFilter: AdvisorFilter;
  sortBy: GroupSortField;
  sortOrder: SortOrder;
}

export const ADVISOR_FILTER_OPTIONS = [
  { label: "All Advisors", value: "ALL" },
  { label: "Assigned", value: "ASSIGNED" },
  { label: "Unassigned", value: "UNASSIGNED" },
] as const;

export function getGroupLeader(group: ProjectGroup): GroupMember | undefined {
  return group.members.find((member) => member.isLeader);
}

export function getGroupAdvisor(group: ProjectGroup) {
  return group.advisorAssignments[0]?.advisor.user ?? null;
}

export function formatPersonName(person: {
  firstName: string;
  lastName: string;
}): string {
  return `${person.firstName} ${person.lastName}`;
}

function matchesGroupSearch(group: ProjectGroup, query: string): boolean {
  if (!query) return true;

  if (group.name.toLowerCase().includes(query)) return true;
  if (group.academicCycle.name.toLowerCase().includes(query)) return true;

  const advisor = getGroupAdvisor(group);
  if (advisor && formatPersonName(advisor).toLowerCase().includes(query)) {
    return true;
  }

  return group.members.some((member) => {
    const fullName = formatPersonName(member.student.user).toLowerCase();
    const studentId = member.student.user.studentId?.toLowerCase() ?? "";
    return fullName.includes(query) || studentId.includes(query);
  });
}

function compareGroups(
  a: ProjectGroup,
  b: ProjectGroup,
  sortBy: GroupSortField,
): number {
  if (sortBy === "name") {
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  }
  if (sortBy === "cycle") {
    return a.academicCycle.name.localeCompare(b.academicCycle.name, undefined, {
      sensitivity: "base",
    });
  }
  if (sortBy === "members") {
    return a.members.length - b.members.length;
  }
  const timeA = Date.parse(a.createdAt) || 0;
  const timeB = Date.parse(b.createdAt) || 0;
  return timeA - timeB;
}

export function filterAndSortGroups(
  groups: readonly ProjectGroup[],
  options: GroupFilterSortOptions,
): ProjectGroup[] {
  const query = options.search.trim().toLowerCase();

  const filtered = groups.filter((group) => {
    if (options.cycleId !== "ALL" && group.academicCycleId !== options.cycleId) {
      return false;
    }

    const hasAdvisor = getGroupAdvisor(group) !== null;
    if (options.advisorFilter === "ASSIGNED" && !hasAdvisor) return false;
    if (options.advisorFilter === "UNASSIGNED" && hasAdvisor) return false;

    return matchesGroupSearch(group, query);
  });

  const direction = options.sortOrder === "asc" ? 1 : -1;
  return [...filtered].sort(
    (a, b) => compareGroups(a, b, options.sortBy) * direction,
  );
}
