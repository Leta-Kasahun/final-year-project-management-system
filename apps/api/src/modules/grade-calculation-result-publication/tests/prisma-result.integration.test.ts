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
  ResultHistoryAction,
  ResultStatus,
  TitleDecisionType,
  TitleRoundStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import {
  ConflictError,
  ValidationError,
  signAccessToken,
} from "../../../shared/index.js";
import {
  MockResultRepository,
  PrismaResultRepository,
  createModule10Repository,
} from "../repository/index.js";
import type { ResultActorContext } from "../services/result-authorization.js";
import { finalizeResult } from "../services/result-finalization.service.js";
import { updateDraftIndividualMark } from "../services/result-individual-mark.service.js";
import { validateFinalizationReadiness } from "../services/result-validation.service.js";

describe("Module 10 PostgreSQL & Prisma Integration (Phase 4.2)", () => {
  const repo = new PrismaResultRepository();
  const suffix = randomUUID().slice(0, 8);
  const createdUserIds: string[] = [];
  let cycleId = "";
  let groupId = "";
  let secondGroupId = "";
  let defenseId = "";
  let secondDefenseId = "";
  let student1ProfileId = "";
  let student2ProfileId = "";
  let student3ProfileId = "";
  let student1UserId = "";
  let student2UserId = "";
  let examinerUserId = "";
  let otherExaminerUserId = "";
  let deptHeadUserId = "";
  let grade1Id = "";
  let grade2Id = "";
  let grade3Id = "";
  let server: http.Server;
  let baseUrl = "";
  let examinerToken = "";
  let otherExaminerToken = "";

  async function seedUser(
    role: UserRole,
    label: string,
    universityId: string | null = null,
  ) {
    const user = await prisma.user.create({
      data: {
        firstName: label,
        lastName: `M10-${suffix}`,
        username: `m10_${label}_${suffix}`,
        studentId: universityId,
        passwordHash: "m10-integration-hash",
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

  beforeAll(async () => {
    const [s1User, s2User, s3User, examinerUser, otherExaminer, deptHead] =
      await Promise.all([
        seedUser(UserRole.STUDENT, "s1", `UGR/${suffix}/16`),
        seedUser(UserRole.STUDENT, "s2", null),
        seedUser(UserRole.STUDENT, "s3", `UGR/${suffix}/17`),
        seedUser(UserRole.EXAMINER_COMMITTEE, "exm1"),
        seedUser(UserRole.EXAMINER_COMMITTEE, "exm2"),
        seedUser(UserRole.DEPARTMENT_HEAD, "head"),
      ]);

    student1UserId = s1User.id;
    student2UserId = s2User.id;
    examinerUserId = examinerUser.id;
    otherExaminerUserId = otherExaminer.id;
    deptHeadUserId = deptHead.id;

    const [s1, s2, s3] = await Promise.all([
      prisma.student.create({ data: { userId: s1User.id } }),
      prisma.student.create({ data: { userId: s2User.id } }),
      prisma.student.create({ data: { userId: s3User.id } }),
    ]);
    student1ProfileId = s1.id;
    student2ProfileId = s2.id;
    student3ProfileId = s3.id;

    const cycle = await prisma.academicCycle.create({
      data: {
        name: `M10 Integration Cycle ${suffix}`,
        startDate: new Date("2026-09-01T00:00:00Z"),
        endDate: new Date("2027-07-01T00:00:00Z"),
      },
    });
    cycleId = cycle.id;

    const [groupA, groupB] = await Promise.all([
      prisma.projectGroup.create({
        data: { name: `M10 Group A ${suffix}`, academicCycleId: cycleId },
      }),
      prisma.projectGroup.create({
        data: { name: `M10 Group B ${suffix}`, academicCycleId: cycleId },
      }),
    ]);
    groupId = groupA.id;
    secondGroupId = groupB.id;

    await prisma.groupMember.createMany({
      data: [
        {
          groupId,
          studentId: student1ProfileId,
          academicCycleId: cycleId,
          isLeader: true,
        },
        {
          groupId,
          studentId: student2ProfileId,
          academicCycleId: cycleId,
          isLeader: false,
        },
        {
          groupId: secondGroupId,
          studentId: student3ProfileId,
          academicCycleId: cycleId,
          isLeader: true,
        },
      ],
    });

    const round = await prisma.titleSubmissionRound.create({
      data: {
        groupId,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: s1User.id,
        submittedById: s1User.id,
        submittedAt: new Date(),
        titles: {
          create: {
            slotIndex: 1,
            title: `Smart Result System ${suffix}`,
            normalizedTitle: `smart result system ${suffix}`,
            description: "M10 integration test project",
            status: ProjectTitleStatus.APPROVED,
          },
        },
      },
      include: { titles: true },
    });
    const approvedTitle = round.titles[0]!;
    await prisma.titleDecision.create({
      data: {
        roundId: round.id,
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: approvedTitle.id,
        decidedById: examinerUser.id,
      },
    });

    const defenseA = await prisma.defenseRecord.create({
      data: {
        groupId,
        academicCycleId: cycleId,
        approvedTitleId: approvedTitle.id,
        examinerId: examinerUserId,
        createdById: deptHeadUserId,
        status: DefenseStatus.COMPLETED,
        completedAt: new Date(),
      },
    });
    defenseId = defenseA.id;

    const defenseB = await prisma.defenseRecord.create({
      data: {
        groupId: secondGroupId,
        academicCycleId: cycleId,
        approvedTitleId: null,
        examinerId: null,
        createdById: deptHeadUserId,
        status: DefenseStatus.IN_PROGRESS,
      },
    });
    secondDefenseId = defenseB.id;

    const createGrade = async (params: {
      defenseRecordId: string;
      grpId: string;
      studentProfile: string;
      examiner: string;
      status: GradeStatus;
      indivScore: number | null;
    }) =>
      prisma.grade.create({
        data: {
          defenseRecordId: params.defenseRecordId,
          academicCycleId: cycleId,
          groupId: params.grpId,
          studentId: params.studentProfile,
          examinerId: params.examiner,
          status: params.status,
          gradeVersion: 1,
          submittedAt: params.status === GradeStatus.SUBMITTED ? new Date() : null,
          components: {
            create: [
              {
                component: GradeComponentType.DOCUMENTATION,
                maxScore: 30,
                score: 25,
                evaluatorId: params.examiner,
              },
              {
                component: GradeComponentType.IMPLEMENTATION,
                maxScore: 30,
                score: 28,
                evaluatorId: params.examiner,
              },
              {
                component: GradeComponentType.PROPOSAL,
                maxScore: 20,
                score: 17,
                evaluatorId: params.examiner,
              },
              {
                component: GradeComponentType.INDIVIDUAL,
                maxScore: 20,
                score: params.indivScore,
                evaluatorId: params.examiner,
              },
            ],
          },
        },
      });

    const [g1, g2, g3] = await Promise.all([
      createGrade({
        defenseRecordId: defenseId,
        grpId: groupId,
        studentProfile: student1ProfileId,
        examiner: examinerUserId,
        status: GradeStatus.SUBMITTED,
        indivScore: 18,
      }),
      createGrade({
        defenseRecordId: defenseId,
        grpId: groupId,
        studentProfile: student2ProfileId,
        examiner: examinerUserId,
        status: GradeStatus.SUBMITTED,
        indivScore: 19,
      }),
      createGrade({
        defenseRecordId: secondDefenseId,
        grpId: secondGroupId,
        studentProfile: student3ProfileId,
        examiner: otherExaminerUserId,
        status: GradeStatus.DRAFT,
        indivScore: null,
      }),
    ]);

    grade1Id = g1.id;
    grade2Id = g2.id;
    grade3Id = g3.id;

    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1/results`;

    examinerToken = signAccessToken({
      sub: examinerUserId,
      username: examinerUser.username,
      role: UserRole.EXAMINER_COMMITTEE,
    });
    otherExaminerToken = signAccessToken({
      sub: otherExaminerUserId,
      username: otherExaminer.username,
      role: UserRole.EXAMINER_COMMITTEE,
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
    }
    if (cycleId) {
      await prisma.resultHistory.deleteMany({
        where: { result: { academicCycleId: cycleId } },
      });
      await prisma.finalResult.deleteMany({
        where: { academicCycleId: cycleId },
      });
      await prisma.auditLog.deleteMany({
        where: { actorId: { in: createdUserIds } },
      });
      await prisma.defenseRecord.deleteMany({
        where: { academicCycleId: cycleId },
      });
      await prisma.titleDecision.deleteMany({
        where: { round: { groupId } },
      });
      await prisma.titleSubmissionRound.deleteMany({
        where: { groupId },
      });
      await prisma.groupMember.deleteMany({
        where: { academicCycleId: cycleId },
      });
      await prisma.projectGroup.deleteMany({
        where: { academicCycleId: cycleId },
      });
      await prisma.student.deleteMany({
        where: { id: { in: [student1ProfileId, student2ProfileId, student3ProfileId] } },
      });
      await prisma.academicCycle.deleteMany({
        where: { id: cycleId },
      });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
  });

  test("selects repository explicitly and forbids mock mode in production", () => {
    expect(() =>
      createModule10Repository({ nodeEnv: "production", mockMode: true }),
    ).toThrow("MODULE10_MOCK_MODE cannot be enabled in production");

    const devMock = createModule10Repository({
      nodeEnv: "development",
      mockMode: true,
    });
    expect(devMock.isMockMode).toBe(true);
    expect(devMock.repo).toBeInstanceOf(MockResultRepository);

    const testDb = createModule10Repository({ nodeEnv: "test", mockMode: true });
    expect(testDb.isMockMode).toBe(false);
    expect(testDb.repo).toBeInstanceOf(PrismaResultRepository);
  });

  test("creates separate results for multiple students under one defense, maps all student IDs, and prevents duplicates", async () => {
    const upstreamGrades = await repo.listUpstreamGradingRecordsByDefenseId(defenseId);
    expect(upstreamGrades).toHaveLength(2);

    const up1 = await repo.findUpstreamGradingRecordByGradeId(grade1Id);
    const up2 = await repo.findUpstreamGradingRecordByGradeId(grade2Id);
    expect(up1).not.toBeNull();
    expect(up2).not.toBeNull();

    // Student identity separation + nullable universityStudentId
    expect(up1!.studentProfileId).toBe(student1ProfileId);
    expect(up1!.studentUserId).toBe(student1UserId);
    expect(up1!.universityStudentId).toBe(`UGR/${suffix}/16`);
    expect(up1!.projectTitle).toBe(`Smart Result System ${suffix}`);

    expect(up2!.studentProfileId).toBe(student2ProfileId);
    expect(up2!.studentUserId).toBe(student2UserId);
    expect(up2!.universityStudentId).toBeNull();

    const r1 = await repo.createDraftResult({
      id: randomUUID(),
      upstream: up1!,
      actorId: examinerUserId,
    });
    const r2 = await repo.createDraftResult({
      id: randomUUID(),
      upstream: up2!,
      actorId: examinerUserId,
    });

    expect(r1.gradeId).toBe(grade1Id);
    expect(r2.gradeId).toBe(grade2Id);
    expect(r1.defenseRecordId).toBe(defenseId);
    expect(r2.defenseRecordId).toBe(defenseId);

    const byDefense = await repo.findAllByDefenseRecordId(defenseId);
    expect(byDefense).toHaveLength(2);
    expect((await repo.findByGradeId(grade1Id))?.id).toBe(r1.id);
    expect(
      (await repo.findByDefenseAndStudentProfile(defenseId, student2ProfileId))?.id,
    ).toBe(r2.id);

    // Duplicate prevention
    await expect(
      repo.createDraftResult({
        id: randomUUID(),
        upstream: up1!,
        actorId: examinerUserId,
      }),
    ).rejects.toThrow(ConflictError);

    // Filtering & search by university ID
    const searched = await repo.listResults({
      academicCycleId: cycleId,
      search: `UGR/${suffix}/16`,
      examinerId: examinerUserId,
    });
    expect(searched.total).toBe(1);
    expect(searched.items[0]?.id).toBe(r1.id);
  });

  test("enforces fail-closed examiner scope when DefenseRecord.examinerId is null", async () => {
    // grade3 belongs to otherExaminerUserId, but secondDefense has examinerId = null
    expect(await repo.isExaminerAssigned(otherExaminerUserId, secondDefenseId)).toBe(false);
    const scope = await repo.getExaminerAssignmentScope(
      otherExaminerUserId,
      secondDefenseId,
    );
    expect(scope).toEqual({
      examinerUserId: otherExaminerUserId,
      defenseRecordId: secondDefenseId,
      assignedViaDefense: false,
      assignedViaGrade: true,
      isAssigned: false,
    });

    const httpRes = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${otherExaminerToken}` },
    });
    expect(httpRes.status).toBe(200);
    const body = (await httpRes.json()) as { data: { total: number } };
    expect(body.data.total).toBe(0);
  });

  test("rejects incomplete defense, draft grade, and upstream gradeVersion mismatch", async () => {
    const up3 = await repo.findUpstreamGradingRecordByGradeId(grade3Id);
    expect(up3).not.toBeNull();
    const r3 = await repo.createDraftResult({
      id: randomUUID(),
      upstream: up3!,
      actorId: deptHeadUserId,
    });

    const deptActor: ResultActorContext = {
      userId: deptHeadUserId,
      role: "DEPARTMENT_HEAD",
    };

    const readinessIncomplete = await validateFinalizationReadiness(
      r3.id,
      deptActor,
      repo,
    );
    expect(readinessIncomplete.isReady).toBe(false);
    expect(readinessIncomplete.blockingReasons).toContain(
      "Final defense has not been completed",
    );
    expect(readinessIncomplete.blockingReasons).toContain(
      "Upstream student grade has not been submitted",
    );

    // Complete secondDefense while keeping grade3 in DRAFT
    await prisma.defenseRecord.update({
      where: { id: secondDefenseId },
      data: { status: DefenseStatus.COMPLETED, completedAt: new Date() },
    });

    const examinerActor: ResultActorContext = {
      userId: examinerUserId,
      role: "EXAMINER_COMMITTEE",
    };
    const r2 = (await repo.findByGradeId(grade2Id))!;

    // Bump grade2 gradeVersion in PostgreSQL to simulate upstream staleness
    await prisma.grade.update({
      where: { id: grade2Id },
      data: { gradeVersion: { increment: 1 } },
    });

    await expect(
      finalizeResult({ resultId: r2.id, expectedVersion: r2.version }, examinerActor, repo),
    ).rejects.toThrow(ConflictError);

    // Reset grade2 gradeVersion back to 1
    await prisma.grade.update({
      where: { id: grade2Id },
      data: { gradeVersion: 1 },
    });

    // Assign secondDefense examiner and verify DRAFT grade still blocked even on COMPLETED defense
    await prisma.defenseRecord.update({
      where: { id: secondDefenseId },
      data: { examinerId: otherExaminerUserId },
    });
    await prisma.gradeComponent.update({
      where: {
        gradeId_component: {
          gradeId: grade3Id,
          component: GradeComponentType.INDIVIDUAL,
        },
      },
      data: { score: 15 },
    });
    const r3AfterEdit = await updateDraftIndividualMark(
      { resultId: r3.id, expectedVersion: r3.version, individualMark: 15 },
      { userId: otherExaminerUserId, role: "EXAMINER_COMMITTEE" },
      repo,
    );
    expect(r3AfterEdit.individualMark).toBe(15);

    await expect(
      finalizeResult(
        { resultId: r3.id, expectedVersion: r3AfterEdit.version },
        { userId: otherExaminerUserId, role: "EXAMINER_COMMITTEE" },
        repo,
      ),
    ).rejects.toThrow(ValidationError);
  });

  test("handles concurrent individual-mark updates, concurrent finalization, history persistence, and transaction rollback", async () => {
    const r1 = (await repo.findByGradeId(grade1Id))!;
    const r2 = (await repo.findByGradeId(grade2Id))!;
    const examinerActor: ResultActorContext = {
      userId: examinerUserId,
      role: "EXAMINER_COMMITTEE",
    };

    // Concurrent individual-mark updates: only 1 succeeds
    const markRace = await Promise.allSettled([
      updateDraftIndividualMark(
        { resultId: r1.id, expectedVersion: r1.version, individualMark: 14 },
        examinerActor,
        repo,
      ),
      updateDraftIndividualMark(
        { resultId: r1.id, expectedVersion: r1.version, individualMark: 16 },
        examinerActor,
        repo,
      ),
    ]);
    expect(markRace.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(markRace.filter((r) => r.status === "rejected")).toHaveLength(1);
    const updatedR1 = (await repo.findById(r1.id))!;
    expect(updatedR1.version).toBe(2);

    // Transaction rollback when ResultHistory actorId violates FK inside finalizeResultAtomically
    await expect(
      repo.finalizeResultAtomically({
        resultId: updatedR1.id,
        expectedVersion: updatedR1.version,
        documentationMark: 25,
        implementationMark: 28,
        proposalMark: 17,
        individualMark: updatedR1.individualMark!,
        totalMark: 0,
        actorId: randomUUID(), // non-existent User.id triggers FK error on ResultHistory
      }),
    ).rejects.toThrow();

    const afterRollback = (await repo.findById(updatedR1.id))!;
    expect(afterRollback.status).toBe(ResultStatus.DRAFT);
    expect(afterRollback.version).toBe(2);
    expect(afterRollback.totalMark).toBeNull();

    // Concurrent finalization: only 1 succeeds; server calculates authoritative total
    const finRace = await Promise.allSettled([
      finalizeResult(
        { resultId: r2.id, expectedVersion: r2.version },
        examinerActor,
        repo,
      ),
      finalizeResult(
        { resultId: r2.id, expectedVersion: r2.version },
        examinerActor,
        repo,
      ),
    ]);
    expect(finRace.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(finRace.filter((r) => r.status === "rejected")).toHaveLength(1);

    const finalizedR2 = (await repo.findById(r2.id))!;
    expect(finalizedR2.status).toBe(ResultStatus.FINALIZED);
    expect(finalizedR2.totalMark).toBe(89);

    const historyR2 = await repo.findHistoryByResultId(r2.id);
    expect(historyR2.map((h) => h.action)).toEqual([
      ResultHistoryAction.CREATED,
      ResultHistoryAction.FINALIZED,
    ]);

    // Real HTTP route verification against PostgreSQL via app.ts
    const httpFinalize = await fetch(`${baseUrl}/${updatedR1.id}/finalize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examinerToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedVersion: updatedR1.version }),
    });
    expect(httpFinalize.status).toBe(200);
    expect(httpFinalize.headers.get("x-module10-mode")).toBeNull();
    const finBody = (await httpFinalize.json()) as {
      data: { status: string; totalMark: number; version: number };
    };
    expect(finBody.data.status).toBe("FINALIZED");
    expect(finBody.data.totalMark).toBe(
      25 + 28 + 17 + (updatedR1.individualMark ?? 0),
    );
    expect(finBody.data.version).toBe(3);

    const httpHistory = await fetch(`${baseUrl}/${updatedR1.id}/history`, {
      headers: { Authorization: `Bearer ${examinerToken}` },
    });
    expect(httpHistory.status).toBe(200);
    const histBody = (await httpHistory.json()) as {
      data: { items: Array<{ action: string }> };
    };
    expect(histBody.data.items.map((i) => i.action)).toEqual([
      "CREATED",
      "DRAFT_UPDATED",
      "FINALIZED",
    ]);
  });

  test("handles atomic defense/group batch publication, rollback on invalid item, and audit/history persistence", async () => {
    const deptHeadToken = signAccessToken({
      sub: deptHeadUserId,
      username: `m10_head_${suffix}`,
      role: UserRole.DEPARTMENT_HEAD,
    });
    const r1 = (await repo.findByGradeId(grade1Id))!;
    const r2 = (await repo.findByGradeId(grade2Id))!;
    const r3 = (await repo.findByGradeId(grade3Id))!;

    // Rollback check: r1 and r2 are FINALIZED in defenseId, r3 is DRAFT in secondDefenseId
    const badBatch = await fetch(`${baseUrl}/publish-batch`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${deptHeadToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        defenseRecordId: defenseId,
        items: [
          { resultId: r1.id, expectedVersion: r1.version },
          { resultId: r3.id, expectedVersion: r3.version },
        ],
      }),
    });
    expect(badBatch.status).toBe(400);
    expect((await repo.findById(r1.id))?.status).toBe(ResultStatus.FINALIZED);

    // Atomic batch publish of both r1 and r2 in defenseId / groupId
    const okBatch = await fetch(`${baseUrl}/publish-batch`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${deptHeadToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        defenseRecordId: defenseId,
        groupId,
        items: [
          { resultId: r2.id, expectedVersion: r2.version },
          { resultId: r1.id, expectedVersion: r1.version },
        ],
      }),
    });
    expect(okBatch.status).toBe(200);
    const okBody = (await okBatch.json()) as {
      data: { mode: string; publishedCount: number; items: Array<{ status: string }> };
    };
    expect(okBody.data.mode).toBe("ATOMIC");
    expect(okBody.data.publishedCount).toBe(2);
    expect(okBody.data.items.every((i) => i.status === "PUBLISHED")).toBe(true);

    const hist1 = await repo.findHistoryByResultId(r1.id);
    const hist2 = await repo.findHistoryByResultId(r2.id);
    expect(hist1.at(-1)?.action).toBe(ResultHistoryAction.PUBLISHED);
    expect(hist2.at(-1)?.action).toBe(ResultHistoryAction.PUBLISHED);
  });
});
