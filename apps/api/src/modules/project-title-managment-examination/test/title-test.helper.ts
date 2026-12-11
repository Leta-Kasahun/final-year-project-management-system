import { randomUUID } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { app } from "../../../app.js";
import { UserRole } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import { safeDeleteStoredFile, signAccessToken } from "../../../shared/index.js";

export const SAMPLE_PDF_BYTES = Buffer.from(
  "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n",
  "ascii",
);

export interface TitleE2eContext {
  server: http.Server;
  baseUrl: string;
  cycleId: string;
  groupId: string;
  outsiderGroupId: string;
  userIds: string[];
  tokens: {
    leader: string;
    member: string;
    outsider: string;
    unboardedStudent: string;
    advisor: string;
    examiner: string;
    deptHead: string;
    proposal: string;
    superAdmin: string;
  };
}

export async function createTitleE2eContext(): Promise<TitleE2eContext> {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}/api/v1/titles`;

  const suffix = randomUUID().slice(0, 8);
  const makeUser = (role: UserRole, label: string, firstLoginCompleted = true) =>
    prisma.user.create({
      data: {
        firstName: label,
        lastName: "Test",
        username: `e2e_${label}_${suffix}`,
        passwordHash: "not-used-in-jwt-test",
        role,
        isActive: true,
        firstLoginSetup: {
          create: {
            mustChangePassword: !firstLoginCompleted,
            isCompleted: firstLoginCompleted,
          },
        },
      },
    });

  const [
    leaderUser,
    memberUser,
    outsiderUser,
    unboardedUser,
    advisorUser,
    examinerUser,
    deptHeadUser,
    proposalUser,
    superAdminUser,
  ] = await Promise.all([
    makeUser(UserRole.STUDENT, "leader"),
    makeUser(UserRole.STUDENT, "member"),
    makeUser(UserRole.STUDENT, "outsider"),
    makeUser(UserRole.STUDENT, "unboarded", false),
    makeUser(UserRole.ADVISOR, "advisor"),
    makeUser(UserRole.EXAMINER_COMMITTEE, "examiner"),
    makeUser(UserRole.DEPARTMENT_HEAD, "depthead"),
    makeUser(UserRole.PROPOSAL_COMMITTEE, "proposal"),
    makeUser(UserRole.SUPER_ADMIN, "admin"),
  ]);

  const [leaderStudent, memberStudent, outsiderStudent, advisor] =
    await Promise.all([
      prisma.student.create({ data: { userId: leaderUser.id } }),
      prisma.student.create({ data: { userId: memberUser.id } }),
      prisma.student.create({ data: { userId: outsiderUser.id } }),
      prisma.advisor.create({ data: { userId: advisorUser.id } }),
    ]);

  const cycle = await prisma.academicCycle.create({
    data: {
      name: `E2E Cycle ${suffix}`,
      startDate: new Date("2026-01-01T00:00:00Z"),
      endDate: new Date("2027-01-01T00:00:00Z"),
    },
  });

  const group = await prisma.projectGroup.create({
    data: { name: `E2E Group ${suffix}`, academicCycleId: cycle.id },
  });
  const outsiderGroup = await prisma.projectGroup.create({
    data: { name: `E2E Outsider ${suffix}`, academicCycleId: cycle.id },
  });

  await prisma.groupMember.createMany({
    data: [
      { groupId: group.id, studentId: leaderStudent.id, academicCycleId: cycle.id, isLeader: true },
      { groupId: group.id, studentId: memberStudent.id, academicCycleId: cycle.id, isLeader: false },
      { groupId: outsiderGroup.id, studentId: outsiderStudent.id, academicCycleId: cycle.id, isLeader: true },
    ],
  });
  await prisma.advisorAssignment.create({
    data: { groupId: group.id, advisorId: advisor.id },
  });

  const tokenFor = (u: { id: string; username: string; role: UserRole }) =>
    signAccessToken({ sub: u.id, username: u.username, role: u.role });

  return {
    server,
    baseUrl,
    cycleId: cycle.id,
    groupId: group.id,
    outsiderGroupId: outsiderGroup.id,
    userIds: [
      leaderUser.id,
      memberUser.id,
      outsiderUser.id,
      unboardedUser.id,
      advisorUser.id,
      examinerUser.id,
      deptHeadUser.id,
      proposalUser.id,
      superAdminUser.id,
    ],
    tokens: {
      leader: tokenFor(leaderUser),
      member: tokenFor(memberUser),
      outsider: tokenFor(outsiderUser),
      unboardedStudent: tokenFor(unboardedUser),
      advisor: tokenFor(advisorUser),
      examiner: tokenFor(examinerUser),
      deptHead: tokenFor(deptHeadUser),
      proposal: tokenFor(proposalUser),
      superAdmin: tokenFor(superAdminUser),
    },
  };
}

export async function cleanupTitleE2eContext(ctx: TitleE2eContext): Promise<void> {
  const rounds = await prisma.titleSubmissionRound.findMany({
    where: { groupId: { in: [ctx.groupId, ctx.outsiderGroupId] } },
    include: { titles: true },
  });
  for (const r of rounds) {
    for (const t of r.titles) {
      await safeDeleteStoredFile(t.filePath);
    }
  }
  await prisma.titleDecision.deleteMany({
    where: { round: { groupId: { in: [ctx.groupId, ctx.outsiderGroupId] } } },
  });
  await prisma.titleSubmissionRound.deleteMany({
    where: { groupId: { in: [ctx.groupId, ctx.outsiderGroupId] } },
  });
  await prisma.auditLog.deleteMany({ where: { actorId: { in: ctx.userIds } } });
  await prisma.advisorAssignment.deleteMany({
    where: { groupId: { in: [ctx.groupId, ctx.outsiderGroupId] } },
  });
  await prisma.groupMember.deleteMany({
    where: { groupId: { in: [ctx.groupId, ctx.outsiderGroupId] } },
  });
  await prisma.projectGroup.deleteMany({
    where: { id: { in: [ctx.groupId, ctx.outsiderGroupId] } },
  });
  await prisma.academicCycle.deleteMany({ where: { id: ctx.cycleId } });
  await prisma.student.deleteMany({ where: { userId: { in: ctx.userIds } } });
  await prisma.advisor.deleteMany({ where: { userId: { in: ctx.userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: ctx.userIds } } });
  await new Promise<void>((resolve) => ctx.server.close(() => resolve()));
}

export function apiRequest(
  baseUrl: string,
  pathname: string,
  options: RequestInit & { token?: string } = {},
) {
  const { token, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);
  if (token) reqHeaders.set("Authorization", `Bearer ${token}`);
  return fetch(`${baseUrl}${pathname}`, { ...rest, headers: reqHeaders });
}

export function buildPdfForm(bytes: Uint8Array, filename = "concept.pdf", mime = "application/pdf") {
  const form = new FormData();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  form.append("file", new Blob([copy.buffer], { type: mime }), filename);
  return form;
}
