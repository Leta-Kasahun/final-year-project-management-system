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
import { AuditAction, AuditEntityType, signAccessToken } from "../../../shared/index.js";
import { PrismaResultRepository } from "../repository/index.js";

describe("Module 10 M08-to-M10 PostgreSQL Ingestion Integration (Phase 4.4)", () => {
  const repo = new PrismaResultRepository();
  const suffix = randomUUID().slice(0, 8);
  const createdUserIds: string[] = [];
  let cycleId = "";
  let secondCycleId = "";
  let groupSingleId = "";
  let groupMultiId = "";
  let groupMixedId = "";
  let groupPartialId = "";
  let defenseSingleId = "";
  let defenseMultiId = "";
  let defenseInProgressId = "";
  let defensePartialId = "";
  let gradeSingleId = "";
  let gradeMulti1Id = "";
  let gradeMulti2Id = "";
  let gradeInProgressId = "";
  let gradeDraftId = "";
  let gradeMissingCompId = "";
  let gradeInvalidScoreId = "";
  let gradeMismatchCycleId = "";
  let gradeInactiveStudentId = "";
  let gradePartialOk1Id = "";
  let gradePartialConflictId = "";
  let gradePartialOk2Id = "";
  let examiner1Id = "";
  let examiner2Id = "";
  let examiner1Token = "";
  let examiner2Token = "";
  let deptHeadToken = "";
  let studentToken = "";
  let superAdminToken = "";
  let server: http.Server;
  let baseUrl = "";

  async function seedUser(role: UserRole, label: string, active = true) {
    const user = await prisma.user.create({
      data: {
        firstName: label,
        lastName: `Ingest-${suffix}`,
        username: `m10ing_${label}_${suffix}`,
        studentId: role === UserRole.STUDENT ? `ING/${suffix}/${label}` : null,
        passwordHash: "m10-ingest-hash",
        role,
        isActive: active,
        firstLoginSetup: {
          create: { mustChangePassword: false, isCompleted: true },
        },
      },
    });
    createdUserIds.push(user.id);
    return user;
  }

  async function createFullGrade(params: {
    defenseId: string;
    cycleId: string;
    groupId: string;
    studentId: string;
    examinerId: string;
    status: GradeStatus;
    version: number;
    docScore?: number;
    indivScore?: number | null;
    skipIndividual?: boolean;
  }) {
    const components: Array<{
      component: GradeComponentType;
      maxScore: number;
      score: number | null;
      evaluatorId: string;
    }> = [
      {
        component: GradeComponentType.DOCUMENTATION,
        maxScore: 30,
        score: params.docScore ?? 26,
        evaluatorId: params.examinerId,
      },
      {
        component: GradeComponentType.IMPLEMENTATION,
        maxScore: 30,
        score: 27,
        evaluatorId: params.examinerId,
      },
      {
        component: GradeComponentType.PROPOSAL,
        maxScore: 20,
        score: 18,
        evaluatorId: params.examinerId,
      },
    ];
    if (!params.skipIndividual) {
      components.push({
        component: GradeComponentType.INDIVIDUAL,
        maxScore: 20,
        score: params.indivScore === undefined ? 17 : params.indivScore,
        evaluatorId: params.examinerId,
      });
    }

    return prisma.grade.create({
      data: {
        defenseRecordId: params.defenseId,
        academicCycleId: params.cycleId,
        groupId: params.groupId,
        studentId: params.studentId,
        examinerId: params.examinerId,
        status: params.status,
        gradeVersion: params.version,
        submittedAt: params.status === GradeStatus.SUBMITTED ? new Date() : null,
        components: { create: components },
      },
    });
  }

  beforeAll(async () => {
    const [
      exm1,
      exm2,
      head,
      admin,
      s1User,
      s2User,
      s3User,
      s4User,
      s5User,
      s6User,
      s7User,
      s8InactiveUser,
      s9User,
      s10User,
    ] = await Promise.all([
      seedUser(UserRole.EXAMINER_COMMITTEE, "exm1"),
      seedUser(UserRole.EXAMINER_COMMITTEE, "exm2"),
      seedUser(UserRole.DEPARTMENT_HEAD, "head"),
      seedUser(UserRole.SUPER_ADMIN, "admin"),
      seedUser(UserRole.STUDENT, "s1"),
      seedUser(UserRole.STUDENT, "s2"),
      seedUser(UserRole.STUDENT, "s3"),
      seedUser(UserRole.STUDENT, "s4"),
      seedUser(UserRole.STUDENT, "s5"),
      seedUser(UserRole.STUDENT, "s6"),
      seedUser(UserRole.STUDENT, "s7"),
      seedUser(UserRole.STUDENT, "s8", false),
      seedUser(UserRole.STUDENT, "s9"),
      seedUser(UserRole.STUDENT, "s10"),
    ]);

    examiner1Id = exm1.id;
    examiner2Id = exm2.id;
    examiner1Token = signAccessToken({
      sub: exm1.id,
      username: exm1.username,
      role: UserRole.EXAMINER_COMMITTEE,
    });
    examiner2Token = signAccessToken({
      sub: exm2.id,
      username: exm2.username,
      role: UserRole.EXAMINER_COMMITTEE,
    });
    deptHeadToken = signAccessToken({
      sub: head.id,
      username: head.username,
      role: UserRole.DEPARTMENT_HEAD,
    });
    studentToken = signAccessToken({
      sub: s1User.id,
      username: s1User.username,
      role: UserRole.STUDENT,
    });
    superAdminToken = signAccessToken({
      sub: admin.id,
      username: admin.username,
      role: UserRole.SUPER_ADMIN,
    });

    const students = await Promise.all(
      [
        s1User,
        s2User,
        s3User,
        s4User,
        s5User,
        s6User,
        s7User,
        s8InactiveUser,
        s9User,
        s10User,
      ].map((u) => prisma.student.create({ data: { userId: u.id } })),
    );
    const [sp1, sp2, sp3, sp4, sp5, sp6, sp7, sp8, sp9, sp10] = students;

    const [cycle1, cycle2] = await Promise.all([
      prisma.academicCycle.create({
        data: {
          name: `M10 Ingest Cycle ${suffix}`,
          startDate: new Date("2026-09-01T00:00:00Z"),
          endDate: new Date("2027-07-01T00:00:00Z"),
        },
      }),
      prisma.academicCycle.create({
        data: {
          name: `M10 Ingest Cycle B ${suffix}`,
          startDate: new Date("2027-09-01T00:00:00Z"),
          endDate: new Date("2028-07-01T00:00:00Z"),
        },
      }),
    ]);
    cycleId = cycle1.id;
    secondCycleId = cycle2.id;

    const [gSingle, gMulti, gMixed, gPartial] = await Promise.all([
      prisma.projectGroup.create({ data: { name: `Single ${suffix}`, academicCycleId: cycleId } }),
      prisma.projectGroup.create({ data: { name: `Multi ${suffix}`, academicCycleId: cycleId } }),
      prisma.projectGroup.create({ data: { name: `Mixed ${suffix}`, academicCycleId: cycleId } }),
      prisma.projectGroup.create({ data: { name: `Partial ${suffix}`, academicCycleId: cycleId } }),
    ]);
    groupSingleId = gSingle.id;
    groupMultiId = gMulti.id;
    groupMixedId = gMixed.id;
    groupPartialId = gPartial.id;

    const round = await prisma.titleSubmissionRound.create({
      data: {
        groupId: groupMultiId,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: s2User.id,
        submittedById: s2User.id,
        submittedAt: new Date(),
        titles: {
          create: {
            slotIndex: 1,
            title: `Ingest System ${suffix}`,
            normalizedTitle: `ingest system ${suffix}`,
            description: "M10 ingestion test title",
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
        decidedById: exm1.id,
      },
    });

    const [dSingle, dMulti, dInProg, dPartial] = await Promise.all([
      prisma.defenseRecord.create({
        data: {
          groupId: groupSingleId,
          academicCycleId: cycleId,
          examinerId: examiner1Id,
          createdById: head.id,
          status: DefenseStatus.COMPLETED,
          completedAt: new Date(),
        },
      }),
      prisma.defenseRecord.create({
        data: {
          groupId: groupMultiId,
          academicCycleId: cycleId,
          approvedTitleId: titleId,
          examinerId: examiner1Id,
          createdById: head.id,
          status: DefenseStatus.COMPLETED,
          completedAt: new Date(),
        },
      }),
      prisma.defenseRecord.create({
        data: {
          groupId: groupMixedId,
          academicCycleId: cycleId,
          examinerId: examiner2Id,
          createdById: head.id,
          status: DefenseStatus.IN_PROGRESS,
        },
      }),
      prisma.defenseRecord.create({
        data: {
          groupId: groupPartialId,
          academicCycleId: cycleId,
          examinerId: examiner1Id,
          createdById: head.id,
          status: DefenseStatus.COMPLETED,
          completedAt: new Date(),
        },
      }),
    ]);
    defenseSingleId = dSingle.id;
    defenseMultiId = dMulti.id;
    defenseInProgressId = dInProg.id;
    defensePartialId = dPartial.id;

    // dMixedCompleted completed defense with ineligible/invalid grades assigned to examiner2
    const dMixedCompleted = await prisma.defenseRecord.create({
      data: {
        groupId: groupMixedId,
        academicCycleId: cycleId,
        examinerId: examiner2Id,
        createdById: head.id,
        status: DefenseStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    const createdGrades = await Promise.all([
      createFullGrade({
        defenseId: defenseSingleId,
        cycleId,
        groupId: groupSingleId,
        studentId: sp1!.id,
        examinerId: examiner1Id,
        status: GradeStatus.SUBMITTED,
        version: 3,
      }),
      createFullGrade({
        defenseId: defenseMultiId,
        cycleId,
        groupId: groupMultiId,
        studentId: sp2!.id,
        examinerId: examiner1Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
        indivScore: 18,
      }),
      createFullGrade({
        defenseId: defenseMultiId,
        cycleId,
        groupId: groupMultiId,
        studentId: sp3!.id,
        examinerId: examiner1Id,
        status: GradeStatus.SUBMITTED,
        version: 2,
        indivScore: 19,
      }),
      createFullGrade({
        defenseId: defenseInProgressId,
        cycleId,
        groupId: groupMixedId,
        studentId: sp4!.id,
        examinerId: examiner1Id, // Grade.examinerId = exm1 while DefenseRecord.examinerId = exm2
        status: GradeStatus.SUBMITTED,
        version: 1,
      }),
      createFullGrade({
        defenseId: dMixedCompleted.id,
        cycleId,
        groupId: groupMixedId,
        studentId: sp5!.id,
        examinerId: examiner2Id,
        status: GradeStatus.DRAFT,
        version: 1,
      }),
      createFullGrade({
        defenseId: dMixedCompleted.id,
        cycleId,
        groupId: groupMixedId,
        studentId: sp6!.id,
        examinerId: examiner2Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
        skipIndividual: true,
      }),
      createFullGrade({
        defenseId: dMixedCompleted.id,
        cycleId,
        groupId: groupMixedId,
        studentId: sp7!.id,
        examinerId: examiner2Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
        docScore: 35,
      }),
      createFullGrade({
        defenseId: dMixedCompleted.id,
        cycleId,
        groupId: groupMixedId,
        studentId: sp8!.id,
        examinerId: examiner2Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
      }),
      createFullGrade({
        defenseId: dMixedCompleted.id,
        cycleId: secondCycleId, // mismatched academicCycleId vs DefenseRecord
        groupId: groupMixedId,
        studentId: sp9!.id,
        examinerId: examiner2Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
      }),
      // Partial-failure batch on dPartial: sp10 ok, sp1 already has result in cycleId (triggers P2002), sp4 ok
      createFullGrade({
        defenseId: defensePartialId,
        cycleId,
        groupId: groupPartialId,
        studentId: sp10!.id,
        examinerId: examiner1Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
      }),
      createFullGrade({
        defenseId: defensePartialId,
        cycleId,
        groupId: groupPartialId,
        studentId: sp1!.id,
        examinerId: examiner1Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
      }),
      createFullGrade({
        defenseId: defensePartialId,
        cycleId,
        groupId: groupPartialId,
        studentId: sp4!.id,
        examinerId: examiner1Id,
        status: GradeStatus.SUBMITTED,
        version: 1,
      }),
    ]);

    gradeSingleId = createdGrades[0]!.id;
    gradeMulti1Id = createdGrades[1]!.id;
    gradeMulti2Id = createdGrades[2]!.id;
    gradeInProgressId = createdGrades[3]!.id;
    gradeDraftId = createdGrades[4]!.id;
    gradeMissingCompId = createdGrades[5]!.id;
    gradeInvalidScoreId = createdGrades[6]!.id;
    gradeInactiveStudentId = createdGrades[7]!.id;
    gradeMismatchCycleId = createdGrades[8]!.id;
    gradePartialOk1Id = createdGrades[9]!.id;
    gradePartialConflictId = createdGrades[10]!.id;
    gradePartialOk2Id = createdGrades[11]!.id;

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
    if (cycleId || secondCycleId) {
      const cycleIds = [cycleId, secondCycleId].filter(Boolean);
      await prisma.resultHistory.deleteMany({
        where: { result: { academicCycleId: { in: cycleIds } } },
      });
      await prisma.finalResult.deleteMany({
        where: { academicCycleId: { in: cycleIds } },
      });
      await prisma.auditLog.deleteMany({
        where: { actorId: { in: createdUserIds } },
      });
      await prisma.defenseRecord.deleteMany({
        where: { academicCycleId: { in: cycleIds } },
      });
      if (groupMultiId) {
        await prisma.titleDecision.deleteMany({
          where: { round: { groupId: groupMultiId } },
        });
        await prisma.titleSubmissionRound.deleteMany({
          where: { groupId: groupMultiId },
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
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }
  });

  test("ingests single submitted grade, preserves sourceGradeVersion, and writes ResultHistory & AuditLog", async () => {
    const res = await fetch(`${baseUrl}/ingest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examiner1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ defenseRecordId: defenseSingleId }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      success: boolean;
      data: {
        scanned: number;
        eligible: number;
        created: number;
        alreadyExists: number;
        skipped: number;
        failed: number;
      };
    };
    expect(body.success).toBe(true);
    expect(body.data).toMatchObject({
      scanned: 1,
      eligible: 1,
      created: 1,
      alreadyExists: 0,
      skipped: 0,
      failed: 0,
    });

    const created = await repo.findByGradeId(gradeSingleId);
    expect(created).not.toBeNull();
    expect(created!.sourceGradeVersion).toBe(3);
    expect(created!.status).toBe(ResultStatus.DRAFT);
    expect(created!.totalMark).toBeNull();

    const history = await repo.findHistoryByResultId(created!.id);
    expect(history).toHaveLength(1);
    expect(history[0]?.action).toBe(ResultHistoryAction.CREATED);
    expect(history[0]?.actorId).toBe(examiner1Id);

    const audits = await prisma.auditLog.findMany({
      where: {
        entityType: AuditEntityType.FINAL_RESULT,
        entityId: created!.id,
        action: AuditAction.RESULT_DRAFT_CREATED,
      },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]?.actorId).toBe(examiner1Id);
  });

  test("handles concurrent multi-student ingestion safely and preserves existing DRAFT and FINALIZED results", async () => {
    // Concurrent HTTP ingestion requests for the same multi-student defense
    const [rA, rB] = await Promise.all([
      fetch(`${baseUrl}/ingest`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${examiner1Token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ defenseRecordId: defenseMultiId }),
      }),
      fetch(`${baseUrl}/ingest`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${examiner1Token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ defenseRecordId: defenseMultiId }),
      }),
    ]);

    expect(rA.status).toBe(200);
    expect(rB.status).toBe(200);

    const bA = (await rA.json()) as { data: { created: number; alreadyExists: number; failed: number } };
    const bB = (await rB.json()) as { data: { created: number; alreadyExists: number; failed: number } };
    expect(bA.data.failed).toBe(0);
    expect(bB.data.failed).toBe(0);
    expect(bA.data.created + bB.data.created).toBe(2);
    expect(bA.data.alreadyExists + bB.data.alreadyExists).toBe(2);

    const results = await repo.findAllByDefenseRecordId(defenseMultiId);
    expect(results).toHaveLength(2);
    const m1 = (await repo.findByGradeId(gradeMulti1Id))!;
    const m2 = (await repo.findByGradeId(gradeMulti2Id))!;
    expect(m1.sourceGradeVersion).toBe(1);
    expect(m2.sourceGradeVersion).toBe(2);

    // Edit DRAFT m1 and finalize m2
    const patchRes = await fetch(`${baseUrl}/${m1.id}/individual-mark`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${examiner1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ individualMark: 11, expectedVersion: m1.version }),
    });
    expect(patchRes.status).toBe(200);

    const finRes = await fetch(`${baseUrl}/${m2.id}/finalize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examiner1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expectedVersion: m2.version }),
    });
    expect(finRes.status).toBe(200);

    // Repeat ingestion must not overwrite edited DRAFT m1 or FINALIZED m2
    const repeatRes = await fetch(`${baseUrl}/ingest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examiner1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ defenseRecordId: defenseMultiId }),
    });
    expect(repeatRes.status).toBe(200);
    const repeatBody = (await repeatRes.json()) as {
      data: { created: number; alreadyExists: number };
    };
    expect(repeatBody.data.created).toBe(0);
    expect(repeatBody.data.alreadyExists).toBe(2);

    const afterM1 = (await repo.findByGradeId(gradeMulti1Id))!;
    const afterM2 = (await repo.findByGradeId(gradeMulti2Id))!;
    expect(afterM1.individualMark).toBe(11);
    expect(afterM1.version).toBe(2);
    expect(afterM2.status).toBe(ResultStatus.FINALIZED);
    expect(afterM2.totalMark).toBe(90);
    expect(afterM2.version).toBe(2);
  });

  test("skips IN_PROGRESS defenses, DRAFT grades, missing/invalid components, and mismatched/inactive student records", async () => {
    const res = await fetch(`${baseUrl}/ingest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examiner2Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ academicCycleId: cycleId, groupId: groupMixedId }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: {
        scanned: number;
        eligible: number;
        created: number;
        skipped: number;
        items: Array<{ gradeId: string; status: string; reason: string | null }>;
      };
    };

    expect(body.data.scanned).toBe(5);
    expect(body.data.eligible).toBe(0);
    expect(body.data.created).toBe(0);
    expect(body.data.skipped).toBe(5);

    const checkedIds = [
      gradeInProgressId,
      gradeDraftId,
      gradeMissingCompId,
      gradeInvalidScoreId,
      gradeInactiveStudentId,
    ];
    for (const id of checkedIds) {
      expect(await repo.findByGradeId(id)).toBeNull();
    }

    // Mismatched Grade.academicCycleId on secondCycleId also skipped cleanly
    const mismatchRes = await fetch(`${baseUrl}/ingest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examiner2Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ academicCycleId: secondCycleId }),
    });
    expect(mismatchRes.status).toBe(200);
    const mismatchBody = (await mismatchRes.json()) as {
      data: { scanned: number; skipped: number; created: number };
    };
    expect(mismatchBody.data.scanned).toBe(1);
    expect(mismatchBody.data.skipped).toBe(1);
    expect(await repo.findByGradeId(gradeMismatchCycleId)).toBeNull();
  });

  test("enforces fail-closed examiner assignment, unauthorized role denials, allows DEPARTMENT_HEAD ingestion, and isolates partial P2002 failures", async () => {
    // Unauthorized roles denied
    for (const token of [studentToken, superAdminToken]) {
      const denied = await fetch(`${baseUrl}/ingest`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(denied.status).toBe(403);
    }

    // Department Head can trigger ingestion for an eligible defense (idempotent across already-ingested defenseMultiId)
    const headIngestRes = await fetch(`${baseUrl}/ingest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${deptHeadToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ defenseRecordId: defenseMultiId }),
    });
    expect(headIngestRes.status).toBe(200);
    const headBody = (await headIngestRes.json()) as {
      data: { created: number; alreadyExists: number };
    };
    expect(headBody.data.created).toBe(0);
    expect(headBody.data.alreadyExists).toBe(2);

    // Unassigned examiner denied even if Grade.examinerId matched (defenseInProgressId belongs to exm2 while gradeInProgress has exm1)
    const unassignedDefense = await fetch(`${baseUrl}/ingest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examiner1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ defenseRecordId: defenseInProgressId }),
    });
    expect(unassignedDefense.status).toBe(403);

    // Partial failure isolation: defensePartial has sp10 (ok), sp1 (already has result in cycleId via defenseSingle!), sp4 (ok)
    const partialRes = await fetch(`${baseUrl}/ingest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${examiner1Token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ defenseRecordId: defensePartialId }),
    });
    expect(partialRes.status).toBe(200);
    const partialBody = (await partialRes.json()) as {
      data: {
        scanned: number;
        eligible: number;
        created: number;
        failed: number;
        items: Array<{ gradeId: string; status: string }>;
      };
    };
    expect(partialBody.data.scanned).toBe(3);
    expect(partialBody.data.eligible).toBe(3);
    expect(partialBody.data.created).toBe(2);
    expect(partialBody.data.failed).toBe(1);

    expect(await repo.findByGradeId(gradePartialOk1Id)).not.toBeNull();
    expect(await repo.findByGradeId(gradePartialConflictId)).toBeNull();
    expect(await repo.findByGradeId(gradePartialOk2Id)).not.toBeNull();
  });
});
