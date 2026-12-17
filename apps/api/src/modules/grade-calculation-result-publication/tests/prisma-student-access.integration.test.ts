import { randomUUID } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { app } from "../../../app.js";
import {
  DefenseStatus,
  GradeComponentType,
  GradeStatus,
  ProjectTitleStatus,
  ResultStatus,
  TitleDecisionType,
  TitleRoundStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import { signAccessToken } from "../../../shared/index.js";

describe("Module 10 Student Published Results & Access Security (Phase 4.5)", () => {
  const suffix = randomUUID().slice(0, 8);
  const createdUserIds: string[] = [];
  let cycle1Id = "";
  let cycle2Id = "";
  let group1Id = "";
  let group2Id = "";
  let s1DraftResultId = "";
  let s1PublishedResultId = "";
  let s1Token = "";
  let sNoProfileToken = "";
  let examinerToken = "";
  let deptHeadToken = "";
  let superAdminToken = "";
  let server: http.Server;
  let baseUrl = "";

  async function seedUser(role: UserRole, label: string) {
    const user = await prisma.user.create({
      data: {
        firstName: label,
        lastName: `Pub-${suffix}`,
        username: `m10pub_${label}_${suffix}`,
        studentId: role === UserRole.STUDENT ? `PUB/${suffix}/${label}` : null,
        passwordHash: "m10-pub-hash",
        role,
        isActive: true,
        firstLoginSetup: {
          create: { mustChangePassword: false, isCompleted: true },
        },
      },
    });
    createdUserIds.push(user.id);
    return user;
  }

  async function seedSubmittedGrade(params: {
    defenseId: string;
    cycleId: string;
    groupId: string;
    studentId: string;
    examinerId: string;
  }) {
    return prisma.grade.create({
      data: {
        defenseRecordId: params.defenseId,
        academicCycleId: params.cycleId,
        groupId: params.groupId,
        studentId: params.studentId,
        examinerId: params.examinerId,
        status: GradeStatus.SUBMITTED,
        gradeVersion: 1,
        submittedAt: new Date(),
        components: {
          create: [
            { component: GradeComponentType.DOCUMENTATION, maxScore: 30, score: 26, evaluatorId: params.examinerId },
            { component: GradeComponentType.IMPLEMENTATION, maxScore: 30, score: 27, evaluatorId: params.examinerId },
            { component: GradeComponentType.PROPOSAL, maxScore: 20, score: 18, evaluatorId: params.examinerId },
            { component: GradeComponentType.INDIVIDUAL, maxScore: 20, score: 19, evaluatorId: params.examinerId },
          ],
        },
      },
    });
  }

  beforeAll(async () => {
    const [exm, head, admin, s1User, s2User, sNoProfileUser] = await Promise.all([
      seedUser(UserRole.EXAMINER_COMMITTEE, "exm"),
      seedUser(UserRole.DEPARTMENT_HEAD, "head"),
      seedUser(UserRole.SUPER_ADMIN, "admin"),
      seedUser(UserRole.STUDENT, "s1"),
      seedUser(UserRole.STUDENT, "s2"),
      seedUser(UserRole.STUDENT, "noprof"),
    ]);

    examinerToken = signAccessToken({ sub: exm.id, username: exm.username, role: UserRole.EXAMINER_COMMITTEE });
    deptHeadToken = signAccessToken({ sub: head.id, username: head.username, role: UserRole.DEPARTMENT_HEAD });
    superAdminToken = signAccessToken({ sub: admin.id, username: admin.username, role: UserRole.SUPER_ADMIN });
    s1Token = signAccessToken({ sub: s1User.id, username: s1User.username, role: UserRole.STUDENT });
    sNoProfileToken = signAccessToken({ sub: sNoProfileUser.id, username: sNoProfileUser.username, role: UserRole.STUDENT });

    const [sp1, sp2] = await Promise.all([
      prisma.student.create({ data: { userId: s1User.id } }),
      prisma.student.create({ data: { userId: s2User.id } }),
    ]);

    const [c1, c2, c3] = await Promise.all([
      prisma.academicCycle.create({
        data: { name: `Cycle 1 ${suffix}`, startDate: new Date("2025-09-01Z"), endDate: new Date("2026-07-01Z") },
      }),
      prisma.academicCycle.create({
        data: { name: `Cycle 2 ${suffix}`, startDate: new Date("2026-09-01Z"), endDate: new Date("2027-07-01Z") },
      }),
      prisma.academicCycle.create({
        data: { name: `Cycle 3 ${suffix}`, startDate: new Date("2027-09-01Z"), endDate: new Date("2028-07-01Z") },
      }),
    ]);
    cycle1Id = c1.id;
    cycle2Id = c2.id;

    const [g1, g2, g3] = await Promise.all([
      prisma.projectGroup.create({ data: { name: `Alpha ${suffix}`, academicCycleId: cycle1Id } }),
      prisma.projectGroup.create({ data: { name: `Beta ${suffix}`, academicCycleId: cycle2Id } }),
      prisma.projectGroup.create({ data: { name: `Gamma ${suffix}`, academicCycleId: c3.id } }),
    ]);
    group1Id = g1.id;
    group2Id = g2.id;

    const round = await prisma.titleSubmissionRound.create({
      data: {
        groupId: group1Id,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: s1User.id,
        submittedById: s1User.id,
        submittedAt: new Date(),
        titles: {
          create: {
            slotIndex: 1,
            title: `Published Project ${suffix}`,
            normalizedTitle: `published project ${suffix}`,
            description: "Phase 4.5 student result integration",
            status: ProjectTitleStatus.APPROVED,
          },
        },
      },
      include: { titles: true },
    });
    const titleId = round.titles[0]!.id;
    await prisma.titleDecision.create({
      data: {
        roundId: round.id,
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: titleId,
        decidedById: exm.id,
      },
    });

    const [d1, d2, d3] = await Promise.all([
      prisma.defenseRecord.create({
        data: {
          groupId: group1Id,
          academicCycleId: cycle1Id,
          approvedTitleId: titleId,
          examinerId: exm.id,
          createdById: head.id,
          status: DefenseStatus.COMPLETED,
          completedAt: new Date(),
        },
      }),
      prisma.defenseRecord.create({
        data: {
          groupId: group2Id,
          academicCycleId: cycle2Id,
          examinerId: exm.id,
          createdById: head.id,
          status: DefenseStatus.COMPLETED,
          completedAt: new Date(),
        },
      }),
      prisma.defenseRecord.create({
        data: {
          groupId: g3.id,
          academicCycleId: c3.id,
          examinerId: exm.id,
          createdById: head.id,
          status: DefenseStatus.COMPLETED,
          completedAt: new Date(),
        },
      }),
    ]);

    const [gS1Pub, gS2Pub, gS1Fin, gS1Draft] = await Promise.all([
      seedSubmittedGrade({ defenseId: d1.id, cycleId: cycle1Id, groupId: group1Id, studentId: sp1.id, examinerId: exm.id }),
      seedSubmittedGrade({ defenseId: d1.id, cycleId: cycle1Id, groupId: group1Id, studentId: sp2.id, examinerId: exm.id }),
      seedSubmittedGrade({ defenseId: d2.id, cycleId: cycle2Id, groupId: group2Id, studentId: sp1.id, examinerId: exm.id }),
      seedSubmittedGrade({ defenseId: d3.id, cycleId: c3.id, groupId: g3.id, studentId: sp1.id, examinerId: exm.id }),
    ]);

    const publishedAt = new Date("2026-06-15T12:00:00.000Z");
    const [rS1Pub, , , rS1Draft] = await Promise.all([
      prisma.finalResult.create({
        data: {
          gradeId: gS1Pub.id,
          defenseRecordId: d1.id,
          academicCycleId: cycle1Id,
          groupId: group1Id,
          studentProfileId: sp1.id,
          studentUserId: s1User.id,
          sourceGradeVersion: 1,
          documentationMark: 26,
          implementationMark: 27,
          proposalMark: 18,
          individualMark: 19,
          totalMark: 90,
          status: ResultStatus.PUBLISHED,
          version: 3,
          finalizedById: exm.id,
          finalizedAt: publishedAt,
          publishedById: head.id,
          publishedAt,
        },
      }),
      prisma.finalResult.create({
        data: {
          gradeId: gS2Pub.id,
          defenseRecordId: d1.id,
          academicCycleId: cycle1Id,
          groupId: group1Id,
          studentProfileId: sp2.id,
          studentUserId: s2User.id,
          sourceGradeVersion: 1,
          documentationMark: 26,
          implementationMark: 27,
          proposalMark: 18,
          individualMark: 19,
          totalMark: 90,
          status: ResultStatus.PUBLISHED,
          version: 3,
          finalizedById: exm.id,
          finalizedAt: publishedAt,
          publishedById: head.id,
          publishedAt,
        },
      }),
      prisma.finalResult.create({
        data: {
          gradeId: gS1Fin.id,
          defenseRecordId: d2.id,
          academicCycleId: cycle2Id,
          groupId: group2Id,
          studentProfileId: sp1.id,
          studentUserId: s1User.id,
          sourceGradeVersion: 1,
          documentationMark: 26,
          implementationMark: 27,
          proposalMark: 18,
          individualMark: 19,
          totalMark: 90,
          status: ResultStatus.FINALIZED,
          version: 2,
          finalizedById: exm.id,
          finalizedAt: publishedAt,
        },
      }),
      prisma.finalResult.create({
        data: {
          gradeId: gS1Draft.id,
          defenseRecordId: d3.id,
          academicCycleId: c3.id,
          groupId: g3.id,
          studentProfileId: sp1.id,
          studentUserId: s1User.id,
          sourceGradeVersion: 1,
          documentationMark: 26,
          implementationMark: 27,
          proposalMark: 18,
          individualMark: 19,
          totalMark: null,
          status: ResultStatus.DRAFT,
          version: 1,
        },
      }),
    ]);

    s1PublishedResultId = rS1Pub.id;
    s1DraftResultId = rS1Draft.id;

    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1/results`;
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
    }
    const cycleRows = await prisma.academicCycle.findMany({
      where: { name: { endsWith: suffix } },
      select: { id: true },
    });
    const cycleIds = cycleRows.map((c) => c.id);
    if (cycleIds.length > 0) {
      await prisma.resultHistory.deleteMany({
        where: { result: { academicCycleId: { in: cycleIds } } },
      });
      await prisma.finalResult.deleteMany({
        where: { academicCycleId: { in: cycleIds } },
      });
      await prisma.defenseRecord.deleteMany({
        where: { academicCycleId: { in: cycleIds } },
      });
      if (group1Id) {
        await prisma.titleDecision.deleteMany({
          where: { round: { groupId: group1Id } },
        });
        await prisma.titleSubmissionRound.deleteMany({
          where: { groupId: group1Id },
        });
      }
      await prisma.projectGroup.deleteMany({
        where: { academicCycleId: { in: cycleIds } },
      });
      await prisma.student.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.academicCycle.deleteMany({
        where: { id: { in: cycleIds } },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.auditLog.deleteMany({ where: { actorId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
  });

  test("returns only own PUBLISHED results for authenticated student via M02 Student profile and hides DRAFT/FINALIZED/other students", async () => {
    const res = await fetch(`${baseUrl}/me?page=1&limit=10`, {
      headers: { Authorization: `Bearer ${s1Token}` },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      success: boolean;
      data: {
        total: number;
        items: Array<Record<string, unknown>>;
      };
    };

    expect(body.success).toBe(true);
    expect(body.data.total).toBe(1);
    expect(body.data.items).toHaveLength(1);

    const item = body.data.items[0]!;
    expect(item.id).toBe(s1PublishedResultId);
    expect(item.status).toBe("PUBLISHED");
    expect(item.projectTitle).toBe(`Published Project ${suffix}`);
    expect(item.academicCycleName).toBe(`Cycle 1 ${suffix}`);
    expect(item.groupName).toBe(`Alpha ${suffix}`);
    expect(item.documentationMark).toBe(26);
    expect(item.implementationMark).toBe(27);
    expect(item.proposalMark).toBe(18);
    expect(item.individualMark).toBe(19);
    expect(item.totalMark).toBe(90);
    expect(item.publishedAt).toBe("2026-06-15T12:00:00.000Z");

    // Internal examiner/audit and internal FK database UUIDs must not be exposed on /me
    for (const forbidden of [
      "sourceGradeVersion",
      "finalizedById",
      "publishedById",
      "version",
      "gradeId",
      "defenseRecordId",
      "studentProfileId",
      "studentUserId",
      "academicCycleId",
      "groupId",
      "approvedTitleId",
    ]) {
      expect(forbidden in item).toBe(false);
    }

    // DB pagination metadata accuracy (?page=1&limit=1 and ?page=2&limit=1 beyond end)
    const pagedRes = await fetch(`${baseUrl}/me?page=2&limit=1`, {
      headers: { Authorization: `Bearer ${s1Token}` },
    });
    expect(pagedRes.status).toBe(200);
    const pagedBody = (await pagedRes.json()) as {
      data: { total: number; page: number; limit: number; totalPages: number; items: unknown[] };
    };
    expect(pagedBody.data).toEqual({
      items: [],
      total: 1,
      page: 2,
      limit: 1,
      totalPages: 1,
    });

    // Student without an M02 Student profile sees empty results safely
    const noProfRes = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${sNoProfileToken}` },
    });
    expect(noProfRes.status).toBe(200);
    const noProfBody = (await noProfRes.json()) as { data: { total: number } };
    expect(noProfBody.data.total).toBe(0);
  });

  test("blocks student IDOR queries, blocks student access to examiner endpoints, denies non-students on /me, and leaves /publish withheld pending UD-M10-07", async () => {
    const idorRes = await fetch(`${baseUrl}/me?studentId=other-student`, {
      headers: { Authorization: `Bearer ${s1Token}` },
    });
    expect(idorRes.status).toBe(400);

    for (const path of [
      "",
      `/${s1DraftResultId}`,
      `/${s1PublishedResultId}`,
      `/${s1PublishedResultId}/history`,
    ]) {
      const denied = await fetch(`${baseUrl}${path}`, {
        headers: { Authorization: `Bearer ${s1Token}` },
      });
      expect(denied.status).toBe(403);
    }

    for (const token of [examinerToken, deptHeadToken, superAdminToken]) {
      const denied = await fetch(`${baseUrl}/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(denied.status).toBe(403);
    }

    // Publication requires DEPARTMENT_HEAD (403 for others) and FINALIZED status (409 on DRAFT)
    for (const token of [s1Token, examinerToken, superAdminToken]) {
      const deniedPub = await fetch(`${baseUrl}/${s1DraftResultId}/publish`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ expectedVersion: 1 }),
      });
      expect(deniedPub.status).toBe(403);
    }

    const publishDraftHead = await fetch(`${baseUrl}/${s1DraftResultId}/publish`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${deptHeadToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedVersion: 1 }),
    });
    expect(publishDraftHead.status).toBe(409);
  });
});
