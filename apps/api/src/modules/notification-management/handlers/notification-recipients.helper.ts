import type { UserRole } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";

function uniqueIds(ids: readonly string[]): string[] {
  return Array.from(new Set(ids.filter(Boolean)));
}

function formatFullName(user?: { firstName: string; lastName: string } | null): string | undefined {
  if (!user) return undefined;
  const full = `${user.firstName} ${user.lastName}`.trim();
  return full || undefined;
}

export async function getActiveGroupMemberUserIds(
  groupId: string,
): Promise<string[]> {
  const members = await prisma.groupMember.findMany({
    where: { groupId, leftAt: null },
    select: {
      student: {
        select: { userId: true },
      },
    },
  });
  return uniqueIds(members.map((m) => m.student.userId));
}

export async function getActiveAdvisorUserIds(
  groupId: string,
): Promise<string[]> {
  const assignments = await prisma.advisorAssignment.findMany({
    where: { groupId, endedAt: null },
    select: {
      advisor: {
        select: { userId: true },
      },
    },
  });
  return uniqueIds(assignments.map((a) => a.advisor.userId));
}

export async function getActiveUserIdsByRole(role: UserRole): Promise<string[]> {
  const users = await prisma.user.findMany({
    where: { role, isActive: true },
    select: { id: true },
  });
  return uniqueIds(users.map((u) => u.id));
}

export async function getGroupDisplayName(groupId: string): Promise<string> {
  const group = await prisma.projectGroup.findUnique({
    where: { id: groupId },
    select: { name: true },
  });
  return group?.name ?? "your project group";
}

export async function getUserFullName(userId: string): Promise<string | undefined> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { firstName: true, lastName: true },
  });
  return formatFullName(user);
}

export async function getGroupLeaderName(groupId: string): Promise<string | undefined> {
  const leader = await prisma.groupMember.findFirst({
    where: { groupId, leftAt: null, isLeader: true },
    select: { student: { select: { user: { select: { firstName: true, lastName: true } } } } },
  });
  return formatFullName(leader?.student.user);
}

export async function getActiveAdvisorName(groupId: string): Promise<string | undefined> {
  const assignment = await prisma.advisorAssignment.findFirst({
    where: { groupId, endedAt: null },
    orderBy: { assignedAt: "desc" },
    select: { advisor: { select: { user: { select: { firstName: true, lastName: true } } } } },
  });
  return formatFullName(assignment?.advisor.user);
}
