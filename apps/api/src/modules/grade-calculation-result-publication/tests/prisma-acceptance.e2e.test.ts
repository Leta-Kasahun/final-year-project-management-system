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
import {
  AuditAction,
  AuditEntityType,
  hashPassword,
  signAccessToken,
} from "../../../shared/index.js";
import { PrismaResultRepository, createModule10Repository } from "../repository/index.js";

function extractCookieHeader(res: Response): string {
  const setCookies = res.headers.getSetCookie();
  const pairs = setCookies.map((entry) => entry.split(";")[0]!).filter(Boolean);
  return pairs.join("; ");
}

describe("Module 10 Phase 4.7 Cross-Module Acceptance E2E (M01 -> M02 -> M08 -> M10)", () => {
  const suffix = randomUUID().slice(0, 8);
  const testPassword = `Accept#${suffix}Pass`;
  const repo = new PrismaResultRepository();
  const createdUserIds: string[] = [];
  const createdGroupIds: string[] = [];
  const createdCycleIds: string[] = [];

  let server: http.Server;
  let apiBase = "";
  let resultsUrl = "";
  let defensesUrl = "";

  // User IDs & auth headers (cookies from /api/v1/auth/login + tokens for secondary roles)
  let examinerId = "";
  let otherExaminerId = "";
  let deptHeadId = "";
  let studentAUserId = "";
  let studentBUserId = "";
  let studentAProfileId = "";
  let studentBProfileId = "";
  let studentCProfileId = "";
  let studentDProfileId = "";
  let studentEProfileId = "";
  let studentFProfileId = "";

  let examinerCookie = "";
  let otherExaminerCookie = "";
  let deptHeadCookie = "";
  let studentACookie = "";
  let studentBCookie = "";
  let superAdminCookie = "";
  let advisorToken = "";
  let proposalToken = "";
  let incompleteStudentToken = "";

  // Academic & Defense IDs
  let cycle1Id = "";
  let cycle2Id = "";
  let cycle3Id = "";
  let defenseAId = "";
  let defenseBInProgId = "";
  let defenseCDraftGradeId = "";
  let defenseDOtherExmId = "";
  let defenseEdgeId = "";
  let defensePartialId = "";

  let studentAResultAId = "";
  let studentBResultAId = "";
  let studentAPublishedId = "";
  let studentBPublishedId = "";

  async function seedAuthUser(params: {
    role: UserRole;
    label: string;
    passwordHash: string;
    universityId?: string | null;
    isActive?: boolean;
    firstLoginCompleted?: boolean;
  }) {
    const user = await prisma.user.create({
      data: {
        firstName: params.label,
        lastName: `Acc-${suffix}`,
        username: `m10acc_${params.label}_${suffix}`,
        studentId: params.universityId ?? null,
        passwordHash: params.passwordHash,
        role: params.role,
        isActive: params.isActive ?? true,
        firstLoginSetup: {
          create: {
            mustChangePassword: false,
            isCompleted: params.firstLoginCompleted ?? true,
          },
        },
      },
    });
    createdUserIds.push(user.id);
    return user;
  }

  async function loginViaM01(username: string): Promise<string> {
    const res = await fetch(`${apiBase}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: username, password: testPassword }),
    });
    expect(res.status).toBe(200);
    const cookie = extractCookieHeader(res);
    expect(cookie).toContain("access_token=");
    return cookie;
  }

  async function seedTitleForGroup(groupId: string, creatorId: string, approverId: string, label: string) {
    const round = await prisma.titleSubmissionRound.create({
      data: {
        groupId,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: creatorId,
        submittedById: creatorId,
        submittedAt: new Date(),
        titles: {
          create: {
            slotIndex: 1,
            title: `${label} ${suffix}`,
            normalizedTitle: `${label.toLowerCase()} ${suffix}`,
            description: "Phase 4.7 cross-module acceptance project",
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
        decidedById: approverId,
      },
    });
    return titleId;
  }

  beforeAll(async () => {
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as AddressInfo;
    apiBase = `http://127.0.0.1:${addr.port}/api/v1`;
    resultsUrl = `${apiBase}/results`;
    defensesUrl = `${apiBase}/defenses`;

    const passwordHash = await hashPassword(testPassword);

    const [
      exm,
      otherExm,
      head,
      admin,
      advisor,
      proposal,
      sAUser,
      sBUser,
      sCUser,
      sDUser,
      sEUser,
      sFUser,
      sIncUser,
      sInactUser,
      sMissingCompUser,
      sOverMaxUser,
      sMismatchCycleUser,
    ] = await Promise.all([
      seedAuthUser({ role: UserRole.EXAMINER_COMMITTEE, label: "exm1", passwordHash }),
      seedAuthUser({ role: UserRole.EXAMINER_COMMITTEE, label: "exm2", passwordHash }),
      seedAuthUser({ role: UserRole.DEPARTMENT_HEAD, label: "head", passwordHash }),
      seedAuthUser({ role: UserRole.SUPER_ADMIN, label: "admin", passwordHash }),
      seedAuthUser({ role: UserRole.ADVISOR, label: "adv", passwordHash }),
      seedAuthUser({ role: UserRole.PROPOSAL_COMMITTEE, label: "prop", passwordHash }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sA", passwordHash, universityId: `UGR/${suffix}/01` }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sB", passwordHash, universityId: null }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sC", passwordHash, universityId: `UGR/${suffix}/03` }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sD", passwordHash, universityId: `UGR/${suffix}/04` }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sE", passwordHash, universityId: `UGR/${suffix}/05` }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sF", passwordHash, universityId: `UGR/${suffix}/06` }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sInc", passwordHash, firstLoginCompleted: false }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sInact", passwordHash, isActive: false }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sMiss", passwordHash }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sMax", passwordHash }),
      seedAuthUser({ role: UserRole.STUDENT, label: "sMis", passwordHash }),
    ]);

    examinerId = exm.id;
    otherExaminerId = otherExm.id;
    deptHeadId = head.id;
    studentAUserId = sAUser.id;
    studentBUserId = sBUser.id;

    // Authenticate primary actors via real M01 HTTP /auth/login (HTTP-only cookies)
    [
      examinerCookie,
      otherExaminerCookie,
      deptHeadCookie,
      studentACookie,
      studentBCookie,
      superAdminCookie,
    ] = await Promise.all([
      loginViaM01(exm.username),
      loginViaM01(otherExm.username),
      loginViaM01(head.username),
      loginViaM01(sAUser.username),
      loginViaM01(sBUser.username),
      loginViaM01(admin.username),
    ]);

    advisorToken = signAccessToken({ sub: advisor.id, username: advisor.username, role: UserRole.ADVISOR });
    proposalToken = signAccessToken({ sub: proposal.id, username: proposal.username, role: UserRole.PROPOSAL_COMMITTEE });
    incompleteStudentToken = signAccessToken({ sub: sIncUser.id, username: sIncUser.username, role: UserRole.STUDENT });

    const profiles = await Promise.all([
      prisma.student.create({ data: { userId: sAUser.id } }),
      prisma.student.create({ data: { userId: sBUser.id } }),
      prisma.student.create({ data: { userId: sCUser.id } }),
      prisma.student.create({ data: { userId: sDUser.id } }),
      prisma.student.create({ data: { userId: sEUser.id } }),
      prisma.student.create({ data: { userId: sFUser.id } }),
      prisma.student.create({ data: { userId: sInactUser.id } }),
      prisma.student.create({ data: { userId: sMissingCompUser.id } }),
      prisma.student.create({ data: { userId: sOverMaxUser.id } }),
      prisma.student.create({ data: { userId: sMismatchCycleUser.id } }),
      prisma.student.create({ data: { userId: sIncUser.id } }),
    ]);
    const [spA, spB, spC, spD, spE, spF, spInact, spMiss, spOver, spMismatch, spInc] = profiles;
    studentAProfileId = spA!.id;
    studentBProfileId = spB!.id;
    studentCProfileId = spC!.id;
    studentDProfileId = spD!.id;
    studentEProfileId = spE!.id;
    studentFProfileId = spF!.id;

    const [c1, c2, c3] = await Promise.all([
      prisma.academicCycle.create({ data: { name: `Acc Cycle 1 ${suffix}`, startDate: new Date("2022-09-01Z"), endDate: new Date("2023-07-01Z") } }),
      prisma.academicCycle.create({ data: { name: `Acc Cycle 2 ${suffix}`, startDate: new Date("2023-09-01Z"), endDate: new Date("2024-07-01Z") } }),
      prisma.academicCycle.create({ data: { name: `Acc Cycle 3 ${suffix}`, startDate: new Date("2024-09-01Z"), endDate: new Date("2025-07-01Z") } }),
    ]);
    cycle1Id = c1.id;
    cycle2Id = c2.id;
    cycle3Id = c3.id;
    createdCycleIds.push(cycle1Id, cycle2Id, cycle3Id);

    const groups = await Promise.all([
      prisma.projectGroup.create({ data: { name: `Group A ${suffix}`, academicCycleId: cycle1Id } }),
      prisma.projectGroup.create({ data: { name: `Group B ${suffix}`, academicCycleId: cycle1Id } }),
      prisma.projectGroup.create({ data: { name: `Group C ${suffix}`, academicCycleId: cycle1Id } }),
      prisma.projectGroup.create({ data: { name: `Group D ${suffix}`, academicCycleId: cycle1Id } }),
      prisma.projectGroup.create({ data: { name: `Group Edge ${suffix}`, academicCycleId: cycle1Id } }),
      prisma.projectGroup.create({ data: { name: `Group Partial ${suffix}`, academicCycleId: cycle1Id } }),
      prisma.projectGroup.create({ data: { name: `Group Pub ${suffix}`, academicCycleId: cycle2Id } }),
    ]);
    createdGroupIds.push(...groups.map((g) => g.id));
    const [gA, gB, gC, gD, gEdge, gPartial, gPub] = groups;

    await prisma.groupMember.createMany({
      data: [
        { groupId: gA!.id, studentId: studentAProfileId, academicCycleId: cycle1Id, isLeader: true },
        { groupId: gA!.id, studentId: studentBProfileId, academicCycleId: cycle1Id, isLeader: false },
        { groupId: gB!.id, studentId: studentCProfileId, academicCycleId: cycle1Id, isLeader: true },
        { groupId: gB!.id, studentId: spInc!.id, academicCycleId: cycle1Id, isLeader: false },
        { groupId: gC!.id, studentId: studentDProfileId, academicCycleId: cycle1Id, isLeader: true },
        { groupId: gD!.id, studentId: studentEProfileId, academicCycleId: cycle1Id, isLeader: true },
        { groupId: gPub!.id, studentId: studentAProfileId, academicCycleId: cycle2Id, isLeader: true },
        { groupId: gPub!.id, studentId: studentBProfileId, academicCycleId: cycle2Id, isLeader: false },
      ],
    });

    await Promise.all([
      seedTitleForGroup(gA!.id, studentAUserId, examinerId, "Smart Energy Defense"),
      seedTitleForGroup(gB!.id, sCUser.id, examinerId, "InProgress Defense Project"),
      seedTitleForGroup(gC!.id, sDUser.id, examinerId, "DraftGrade Defense Project"),
      seedTitleForGroup(gD!.id, sEUser.id, otherExaminerId, "OtherExaminer Defense Project"),
      seedTitleForGroup(gPub!.id, studentAUserId, examinerId, "Published Capstone Project"),
    ]);

    // Drive real M08 HTTP APIs to schedule Defense A, B, C, D and submit grades
    async function scheduleViaM08(groupId: string, exmUserId: string): Promise<string> {
      const res = await fetch(defensesUrl, {
        method: "POST",
        headers: { Cookie: deptHeadCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ groupId, examinerId: exmUserId }),
      });
      expect(res.status).toBe(201);
      const body = (await res.json()) as { data: { defense: { id: string } } };
      return body.data.defense.id;
    }

    defenseAId = await scheduleViaM08(gA!.id, examinerId);
    defenseBInProgId = await scheduleViaM08(gB!.id, examinerId);
    defenseCDraftGradeId = await scheduleViaM08(gC!.id, examinerId);
    defenseDOtherExmId = await scheduleViaM08(gD!.id, otherExaminerId);

    // M08 Submit grades on Defense A for studentA & studentB + complete Defense A
    const subA = await fetch(`${defensesUrl}/${defenseAId}/grades/submit`, {
      method: "POST",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          {
            studentId: studentAProfileId,
            documentationMark: 26,
            implementationMark: 27,
            proposalMark: 18,
            individualMark: 19,
          },
          {
            studentId: studentBProfileId,
            documentationMark: 25,
            implementationMark: 28,
            proposalMark: 17,
            individualMark: 16,
          },
        ],
      }),
    });
    expect(subA.status).toBe(200);

    const compA = await fetch(`${defensesUrl}/${defenseAId}`, {
      method: "PATCH",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ status: DefenseStatus.COMPLETED }),
    });
    expect(compA.status).toBe(200);

    // Defense B: submit grades for 1 of 2 active members; M08 transitions SCHEDULED -> IN_PROGRESS
    const subB = await fetch(`${defensesUrl}/${defenseBInProgId}/grades/submit`, {
      method: "POST",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          {
            studentId: studentCProfileId,
            documentationMark: 24,
            implementationMark: 24,
            proposalMark: 16,
            individualMark: 16,
          },
        ],
      }),
    });
    expect(subB.status).toBe(200);
    const subBBody = (await subB.json()) as { data: { defense: { status: DefenseStatus } } };
    expect(subBBody.data.defense.status).toBe(DefenseStatus.IN_PROGRESS);

    // Defense C: save DRAFT grades (not submitted), mark defense COMPLETED
    const putC = await fetch(`${defensesUrl}/${defenseCDraftGradeId}/grades`, {
      method: "PUT",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          {
            studentId: studentDProfileId,
            documentationMark: 22,
            implementationMark: 23,
            proposalMark: 15,
            individualMark: 15,
          },
        ],
      }),
    });
    expect(putC.status).toBe(200);
    const patchC = await fetch(`${defensesUrl}/${defenseCDraftGradeId}`, {
      method: "PATCH",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ status: DefenseStatus.COMPLETED }),
    });
    expect(patchC.status).toBe(200);

    // Defense D: otherExaminer submits (auto-completes single-member defense)
    const subD = await fetch(`${defensesUrl}/${defenseDOtherExmId}/grades/submit`, {
      method: "POST",
      headers: { Cookie: otherExaminerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          {
            studentId: studentEProfileId,
            documentationMark: 28,
            implementationMark: 28,
            proposalMark: 18,
            individualMark: 18,
          },
        ],
      }),
    });
    expect(subD.status).toBe(200);
    const patchD = await fetch(`${defensesUrl}/${defenseDOtherExmId}`, {
      method: "PATCH",
      headers: { Cookie: otherExaminerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ status: DefenseStatus.COMPLETED }),
    });
    expect(patchD.status).toBe(200);

    // Seed defenseEdge (corrupted/ineligible upstream states) & defensePartial (conflict + valid student)
    const dEdge = await prisma.defenseRecord.create({
      data: {
        groupId: gEdge!.id,
        academicCycleId: cycle1Id,
        examinerId,
        createdById: deptHeadId,
        status: DefenseStatus.COMPLETED,
        completedAt: new Date(),
      },
    });
    defenseEdgeId = dEdge.id;

    const dPartial = await prisma.defenseRecord.create({
      data: {
        groupId: gPartial!.id,
        academicCycleId: cycle1Id,
        examinerId,
        createdById: deptHeadId,
        status: DefenseStatus.COMPLETED,
        completedAt: new Date(),
      },
    });
    defensePartialId = dPartial.id;

    const createSubmittedEdgeGrade = (params: {
      defId: string;
      cycId: string;
      grpId: string;
      studId: string;
      doc?: number;
      skipInd?: boolean;
    }) =>
      prisma.grade.create({
        data: {
          defenseRecordId: params.defId,
          academicCycleId: params.cycId,
          groupId: params.grpId,
          studentId: params.studId,
          examinerId,
          status: GradeStatus.SUBMITTED,
          gradeVersion: 1,
          submittedAt: new Date(),
          components: {
            create: [
              { component: GradeComponentType.DOCUMENTATION, maxScore: 30, score: params.doc ?? 25, evaluatorId: examinerId },
              { component: GradeComponentType.IMPLEMENTATION, maxScore: 30, score: 25, evaluatorId: examinerId },
              { component: GradeComponentType.PROPOSAL, maxScore: 20, score: 17, evaluatorId: examinerId },
              ...(params.skipInd
                ? []
                : [{ component: GradeComponentType.INDIVIDUAL, maxScore: 20, score: 17, evaluatorId: examinerId }]),
            ],
          },
        },
      });

    await Promise.all([
      createSubmittedEdgeGrade({ defId: defenseEdgeId, cycId: cycle1Id, grpId: gEdge!.id, studId: spMiss!.id, skipInd: true }),
      createSubmittedEdgeGrade({ defId: defenseEdgeId, cycId: cycle1Id, grpId: gEdge!.id, studId: spOver!.id, doc: 31 }),
      createSubmittedEdgeGrade({ defId: defenseEdgeId, cycId: cycle1Id, grpId: gEdge!.id, studId: spInact!.id }),
      createSubmittedEdgeGrade({ defId: defenseEdgeId, cycId: cycle3Id, grpId: gEdge!.id, studId: spMismatch!.id }),
      createSubmittedEdgeGrade({ defId: defensePartialId, cycId: cycle1Id, grpId: gPartial!.id, studId: studentAProfileId }),
      createSubmittedEdgeGrade({ defId: defensePartialId, cycId: cycle1Id, grpId: gPartial!.id, studId: studentFProfileId }),
    ]);

    // Seed Scenario E isolated PUBLISHED fixture in cycle2 for Student A & Student B (no /publish route used)
    const dPubId = await scheduleViaM08(gPub!.id, examinerId);
    await fetch(`${defensesUrl}/${dPubId}/grades/submit`, {
      method: "POST",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          { studentId: studentAProfileId, documentationMark: 28, implementationMark: 29, proposalMark: 19, individualMark: 18 },
          { studentId: studentBProfileId, documentationMark: 24, implementationMark: 26, proposalMark: 16, individualMark: 17 },
        ],
      }),
    });
    await fetch(`${defensesUrl}/${dPubId}`, {
      method: "PATCH",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ status: DefenseStatus.COMPLETED }),
    });
    const pubGrades = await prisma.grade.findMany({ where: { defenseRecordId: dPubId } });
    const gPubA = pubGrades.find((g) => g.studentId === studentAProfileId)!;
    const gPubB = pubGrades.find((g) => g.studentId === studentBProfileId)!;

    const pubDate = new Date("2027-06-15T10:00:00.000Z");
    const [rPubA, rPubB] = await Promise.all([
      prisma.finalResult.create({
        data: {
          gradeId: gPubA.id,
          defenseRecordId: dPubId,
          academicCycleId: cycle2Id,
          groupId: gPub!.id,
          studentProfileId: studentAProfileId,
          studentUserId: studentAUserId,
          sourceGradeVersion: 1,
          documentationMark: 28,
          implementationMark: 29,
          proposalMark: 19,
          individualMark: 18,
          totalMark: 94,
          status: ResultStatus.PUBLISHED,
          version: 3,
          finalizedById: examinerId,
          finalizedAt: pubDate,
          publishedById: deptHeadId,
          publishedAt: pubDate,
        },
      }),
      prisma.finalResult.create({
        data: {
          gradeId: gPubB.id,
          defenseRecordId: dPubId,
          academicCycleId: cycle2Id,
          groupId: gPub!.id,
          studentProfileId: studentBProfileId,
          studentUserId: studentBUserId,
          sourceGradeVersion: 1,
          documentationMark: 24,
          implementationMark: 26,
          proposalMark: 16,
          individualMark: 17,
          totalMark: 83,
          status: ResultStatus.PUBLISHED,
          version: 3,
          finalizedById: examinerId,
          finalizedAt: pubDate,
          publishedById: deptHeadId,
          publishedAt: pubDate,
        },
      }),
    ]);
    studentAPublishedId = rPubA.id;
    studentBPublishedId = rPubB.id;
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
    if (createdCycleIds.length > 0) {
      await prisma.resultHistory.deleteMany({ where: { result: { academicCycleId: { in: createdCycleIds } } } });
      await prisma.finalResult.deleteMany({ where: { academicCycleId: { in: createdCycleIds } } });
      await prisma.defenseRecord.deleteMany({ where: { academicCycleId: { in: createdCycleIds } } });
    }
    if (createdGroupIds.length > 0) {
      await prisma.titleDecision.deleteMany({ where: { round: { groupId: { in: createdGroupIds } } } });
      await prisma.titleSubmissionRound.deleteMany({ where: { groupId: { in: createdGroupIds } } });
      await prisma.groupMember.deleteMany({ where: { groupId: { in: createdGroupIds } } });
      await prisma.projectGroup.deleteMany({ where: { id: { in: createdGroupIds } } });
    }
    if (createdCycleIds.length > 0) {
      await prisma.academicCycle.deleteMany({ where: { id: { in: createdCycleIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.auditLog.deleteMany({ where: { actorId: { in: createdUserIds } } });
      await prisma.student.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
  });

  test("Scenario A & B: enforces M01 auth/RBAC boundaries and executes idempotent, concurrent M08-to-M10 ingestion", async () => {
    // Unauthenticated & incomplete first-login rejected
    expect((await fetch(resultsUrl)).status).toBe(401);
    expect((await fetch(`${resultsUrl}/ingest`, { method: "POST" })).status).toBe(401);
    expect((await fetch(`${resultsUrl}/me`, { headers: { Authorization: `Bearer ${incompleteStudentToken}` } })).status).toBe(403);

    // Unauthorized roles denied on /ingest (Cookie + Bearer)
    for (const headers of [
      { Cookie: studentACookie },
      { Cookie: superAdminCookie },
      { Authorization: `Bearer ${advisorToken}` },
      { Authorization: `Bearer ${proposalToken}` },
    ]) {
      expect((await fetch(`${resultsUrl}/ingest`, { method: "POST", headers })).status).toBe(403);
    }

    // DEPARTMENT_HEAD is permitted to trigger ingestion under UD-M10-16 (rejected if target defense missing)
    const headMissingDef = await fetch(`${resultsUrl}/ingest`, {
      method: "POST",
      headers: { Cookie: deptHeadCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: "00000000-0000-4000-8000-000000000000" }),
    });
    expect(headMissingDef.status).toBe(404);

    // Client-supplied examinerId rejected; unassigned examiner denied on Defense A
    expect(
      (await fetch(`${resultsUrl}/ingest`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ examinerId: otherExaminerId }),
      })).status,
    ).toBe(400);
    expect(
      (await fetch(`${resultsUrl}/ingest`, {
        method: "POST",
        headers: { Cookie: otherExaminerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ defenseRecordId: defenseAId }),
      })).status,
    ).toBe(403);

    // Concurrent multi-student ingestion for Defense A (triggers P2002 safely; zero duplicates)
    const [conc1, conc2] = await Promise.all([
      fetch(`${resultsUrl}/ingest`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ defenseRecordId: defenseAId }),
      }),
      fetch(`${resultsUrl}/ingest`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ defenseRecordId: defenseAId }),
      }),
    ]);
    expect(conc1.status).toBe(200);
    expect(conc2.status).toBe(200);
    expect(conc1.headers.get("x-module10-mode")).toBeNull();

    const defenseAResults = await repo.findAllByDefenseRecordId(defenseAId);
    expect(defenseAResults).toHaveLength(2);
    const resA = defenseAResults.find((r) => r.studentProfileId === studentAProfileId)!;
    const resB = defenseAResults.find((r) => r.studentProfileId === studentBProfileId)!;
    // Real M08 workflow: createDefense initializes Grade at v1, submitGrades increments to v2
    expect(resA.sourceGradeVersion).toBe(2);
    expect(resB.sourceGradeVersion).toBe(2);
    expect(resB.universityStudentId).toBeNull();
    studentAResultAId = resA.id;
    studentBResultAId = resB.id;

    // Duplicate ingestion does not create duplicates or alter existing rows
    const dupRes = await fetch(`${resultsUrl}/ingest`, {
      method: "POST",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: defenseAId }),
    });
    const dupBody = (await dupRes.json()) as { data: { created: number; alreadyExists: number } };
    expect(dupBody.data).toMatchObject({ created: 0, alreadyExists: 2 });

    // Ineligible records skipped with zero rows created
    for (const [label, defId] of [
      ["defenseBInProgId", defenseBInProgId],
      ["defenseCDraftGradeId", defenseCDraftGradeId],
      ["defenseEdgeId", defenseEdgeId],
    ] as const) {
      const skipRes = await fetch(`${resultsUrl}/ingest`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ defenseRecordId: defId }),
      });
      expect(skipRes.status).toBe(200);
      const skipBody = (await skipRes.json()) as {
        data: { created: number; skipped: number; items?: unknown[] };
      };
      expect({ label, created: skipBody.data.created, items: skipBody.data.items }).toMatchObject({
        label,
        created: 0,
      });
      expect(skipBody.data.skipped).toBeGreaterThanOrEqual(1);
    }

    // Partial batch failure (studentA collides on cycle1Id while studentF succeeds)
    const partialRes = await fetch(`${resultsUrl}/ingest`, {
      method: "POST",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: defensePartialId }),
    });
    expect(partialRes.status).toBe(200);
    const partialBody = (await partialRes.json()) as { data: { created: number; failed: number } };
    expect(partialBody.data).toEqual(expect.objectContaining({ created: 1, failed: 1 }));
    const partialResults = await repo.findAllByDefenseRecordId(defensePartialId);
    expect(partialResults).toHaveLength(1);
    expect(partialResults[0]?.studentProfileId).toBe(studentFProfileId);
  });

  test("Scenario C & D: executes validation, isolated mark edit, atomic concurrent finalization, history, and AuditLog", async () => {
    // Validate Student A draft cleanly without mutation
    const valRes = await fetch(`${resultsUrl}/${studentAResultAId}/validate`, {
      method: "POST",
      headers: { Cookie: examinerCookie },
    });
    expect(valRes.status).toBe(200);
    const valBody = (await valRes.json()) as { data: { isReady: boolean; calculatedTotal: number } };
    expect(valBody.data).toMatchObject({ isReady: true, calculatedTotal: 90 });

    // Invalid mark edits rejected; valid edit affects only Student A
    expect(
      (await fetch(`${resultsUrl}/${studentAResultAId}/individual-mark`, {
        method: "PATCH",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ individualMark: 21, expectedVersion: 1 }),
      })).status,
    ).toBe(400);

    const editA = await fetch(`${resultsUrl}/${studentAResultAId}/individual-mark`, {
      method: "PATCH",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ individualMark: 14, expectedVersion: 1 }),
    });
    expect(editA.status).toBe(200);
    const editABody = (await editA.json()) as { data: { version: number; individualMark: number } };
    expect(editABody.data).toMatchObject({ version: 2, individualMark: 14 });
    const untamperedB = (await repo.findById(studentBResultAId))!;
    expect(untamperedB.individualMark).toBe(16);
    expect(untamperedB.version).toBe(1);

    // Source gradeVersion staleness check prevents finalization until refreshed
    await prisma.grade.update({
      where: { id: untamperedB.gradeId },
      data: { gradeVersion: untamperedB.sourceGradeVersion + 1 },
    });
    const staleVal = await fetch(`${resultsUrl}/${studentBResultAId}/validate`, {
      method: "POST",
      headers: { Cookie: examinerCookie },
    });
    const staleValBody = (await staleVal.json()) as { data: { isReady: boolean } };
    expect(staleValBody.data.isReady).toBe(false);
    expect(
      (await fetch(`${resultsUrl}/${studentBResultAId}/finalize`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 1 }),
      })).status,
    ).toBe(409);
    await prisma.grade.update({
      where: { id: untamperedB.gradeId },
      data: { gradeVersion: untamperedB.sourceGradeVersion },
    });

    // Reject client-supplied totalMark on finalize, and unauthorized roles on finalize
    expect(
      (await fetch(`${resultsUrl}/${studentAResultAId}/finalize`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 2, totalMark: 100 }),
      })).status,
    ).toBe(400);
    for (const cookie of [deptHeadCookie, studentACookie, superAdminCookie]) {
      expect(
        (await fetch(`${resultsUrl}/${studentAResultAId}/finalize`, {
          method: "POST",
          headers: { Cookie: cookie, "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: 2 }),
        })).status,
      ).toBe(403);
    }

    // Concurrent finalization on Student A: exactly 1 succeeds (totalMark = 85), 1 gets 409 Conflict
    const [fin1, fin2] = await Promise.all([
      fetch(`${resultsUrl}/${studentAResultAId}/finalize`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 2 }),
      }),
      fetch(`${resultsUrl}/${studentAResultAId}/finalize`, {
        method: "POST",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 2 }),
      }),
    ]);
    const statuses = [fin1.status, fin2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const finalizedA = (await repo.findById(studentAResultAId))!;
    expect(finalizedA.status).toBe(ResultStatus.FINALIZED);
    expect(finalizedA.totalMark).toBe(85); // 26 + 27 + 18 + 14
    expect(finalizedA.version).toBe(3);

    // Finalized record locked against post-finalization edits, re-finalization, and re-ingestion
    expect(
      (await fetch(`${resultsUrl}/${studentAResultAId}/individual-mark`, {
        method: "PATCH",
        headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ individualMark: 20, expectedVersion: 3 }),
      })).status,
    ).toBe(409);

    const repeatAfterFin = await fetch(`${resultsUrl}/ingest`, {
      method: "POST",
      headers: { Cookie: examinerCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ defenseRecordId: defenseAId }),
    });
    expect(repeatAfterFin.status).toBe(200);
    expect((await repo.findById(studentAResultAId))?.totalMark).toBe(85);
    expect((await repo.findById(studentAResultAId))?.version).toBe(3);

    // Verify ResultHistory & AuditLog completeness + /publish remains unmounted (404)
    const histRes = await fetch(`${resultsUrl}/${studentAResultAId}/history`, {
      headers: { Cookie: deptHeadCookie },
    });
    expect(histRes.status).toBe(200);
    const histBody = (await histRes.json()) as {
      data: { items: Array<{ action: string; version: number; actorId: string }> };
    };
    expect(histBody.data.items.map((i) => [i.action, i.version])).toEqual([
      ["CREATED", 1],
      ["DRAFT_UPDATED", 2],
      ["FINALIZED", 3],
    ]);

    const logs = await prisma.auditLog.findMany({
      where: { entityType: AuditEntityType.FINAL_RESULT, entityId: studentAResultAId },
    });
    const actions = logs.map((l) => l.action);
    expect(actions).toContain(AuditAction.RESULT_DRAFT_CREATED);
    expect(actions).toContain(AuditAction.RESULT_INDIVIDUAL_MARK_UPDATED);
    expect(actions).toContain(AuditAction.RESULT_FINALIZED);

    // Non-DEPARTMENT_HEAD denied on /publish; DRAFT result rejected 409; caller publisherId rejected 400
    for (const cookie of [examinerCookie, studentACookie, superAdminCookie]) {
      expect(
        (await fetch(`${resultsUrl}/${studentAResultAId}/publish`, {
          method: "POST",
          headers: { Cookie: cookie, "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: 3 }),
        })).status,
      ).toBe(403);
    }
    expect(
      (await fetch(`${resultsUrl}/${studentAResultAId}/publish`, {
        method: "POST",
        headers: { Cookie: deptHeadCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 3, publishedById: otherExaminerId }),
      })).status,
    ).toBe(400);
    expect(
      (await fetch(`${resultsUrl}/${studentBResultAId}/publish`, {
        method: "POST",
        headers: { Cookie: deptHeadCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 1 }),
      })).status,
    ).toBe(409);
  });

  test("Scenario E & Repository Modes: enforces two-student isolation on /me, privacy, pagination, publish visibility, and mock/real factory rules", async () => {
    // Student A sees ONLY their pre-published Cycle 2 result BEFORE Defense A result is published
    const [resA, resB] = await Promise.all([
      fetch(`${resultsUrl}/me?page=1&limit=10`, { headers: { Cookie: studentACookie } }),
      fetch(`${resultsUrl}/me?page=1&limit=10`, { headers: { Cookie: studentBCookie } }),
    ]);
    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);

    const bodyA = (await resA.json()) as { data: { total: number; items: Array<Record<string, unknown>> } };
    const bodyB = (await resB.json()) as { data: { total: number; items: Array<Record<string, unknown>> } };

    expect(bodyA.data.total).toBe(1);
    expect(bodyA.data.items[0]?.id).toBe(studentAPublishedId);
    expect(bodyA.data.items[0]?.totalMark).toBe(94);

    // Concurrent publication on finalized Student A result: 1 x 200, 1 x 409, immutable thereafter
    const [pub1, pub2] = await Promise.all([
      fetch(`${resultsUrl}/${studentAResultAId}/publish`, {
        method: "POST",
        headers: { Cookie: deptHeadCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 3 }),
      }),
      fetch(`${resultsUrl}/${studentAResultAId}/publish`, {
        method: "POST",
        headers: { Cookie: deptHeadCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: 3 }),
      }),
    ]);
    expect([pub1.status, pub2.status].sort()).toEqual([200, 409]);

    const publishedLog = await prisma.auditLog.findMany({
      where: {
        entityType: AuditEntityType.FINAL_RESULT,
        entityId: studentAResultAId,
        action: AuditAction.RESULT_PUBLISHED,
      },
    });
    expect(publishedLog).toHaveLength(1);

    // Newly published Defense A result is now visible to Student A via /me
    const afterPubA = await fetch(`${resultsUrl}/me?page=1&limit=10`, {
      headers: { Cookie: studentACookie },
    });
    expect(afterPubA.status).toBe(200);
    const afterBodyA = (await afterPubA.json()) as { data: { total: number; items: Array<{ id: string }> } };
    expect(afterBodyA.data.total).toBe(2);
    expect(afterBodyA.data.items.map((item) => item.id)).toContain(studentAResultAId);
    expect(bodyA.data.items[0]?.status).toBe("PUBLISHED");

    expect(bodyB.data.total).toBe(1);
    expect(bodyB.data.items[0]?.id).toBe(studentBPublishedId);
    expect(bodyB.data.items[0]?.totalMark).toBe(83);

    // Zero internal FK/examiner/audit fields leaked to students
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
      expect(forbidden in bodyA.data.items[0]!).toBe(false);
    }

    // IDOR & unauthorized cross-endpoint protection for both students
    expect((await fetch(`${resultsUrl}/me?studentId=${studentBUserId}`, { headers: { Cookie: studentACookie } })).status).toBe(400);
    expect((await fetch(`${resultsUrl}/${studentAResultAId}`, { headers: { Cookie: studentACookie } })).status).toBe(403);
    expect((await fetch(`${resultsUrl}/${studentBPublishedId}`, { headers: { Cookie: studentACookie } })).status).toBe(403);
    expect((await fetch(`${resultsUrl}/${studentBResultAId}`, { headers: { Cookie: studentBCookie } })).status).toBe(403);

    // Repository factory mode boundary verification
    expect(() => createModule10Repository({ nodeEnv: "production", mockMode: true })).toThrow();
    expect(createModule10Repository({ nodeEnv: "production", mockMode: false }).isMockMode).toBe(false);
    expect(createModule10Repository({ nodeEnv: "test", mockMode: true }).isMockMode).toBe(false);
    expect(createModule10Repository({ nodeEnv: "development", mockMode: true }).isMockMode).toBe(true);
  });
});
