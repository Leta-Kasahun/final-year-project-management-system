import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import "dotenv/config";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { app } from "../../../app.js";
import {
  DefenseHistoryAction,
  DefenseStatus,
  DocumentStatus,
  DocumentType,
  GradeStatus,
  ProjectTitleStatus,
  ProposalStatus,
  TitleDecisionType,
  TitleRoundStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import {
  ensureWorkspaceUploadsDir,
  safeDeleteAbsoluteFile,
  signAccessToken,
  toRelativeUploadPath,
} from "../../../shared/index.js";
import { defenseContractService } from "../services/index.js";

const SAMPLE_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n",
  "ascii",
);

async function apiReq(
  baseUrl: string,
  routePath: string,
  options: RequestInit & { token: string },
) {
  const { token, headers, ...rest } = options;
  return fetch(`${baseUrl}${routePath}`, {
    ...rest,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(headers ?? {}),
    },
  });
}

describe("Module 8 E2E Workflow & Security Tests (Live PostgreSQL)", () => {
  let server: http.Server;
  let baseUrl: string;
  let cycleId: string;
  let eligibleGroupId: string;
  let ineligibleGroupId: string;
  let student1ProfileId: string;
  let student2ProfileId: string;
  let student3ProfileId: string;
  let student1UserId: string;
  let advisorProfileId: string;
  let examinerUserId: string;
  let srsAbsolutePath: string;
  const userIds: string[] = [];

  let tokens: {
    student: string;
    advisor: string;
    proposal: string;
    deptHead: string;
    examiner: string;
    superAdmin: string;
  };

  beforeAll(async () => {
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1/defenses`;

    const suffix = randomUUID().slice(0, 8);
    const makeUser = async (role: UserRole, label: string) => {
      const u = await prisma.user.create({
        data: {
          firstName: label,
          lastName: "E2E",
          username: `m8_${label}_${suffix}`,
          passwordHash: "e2e-test-hash",
          role,
          isActive: true,
          firstLoginSetup: {
            create: { mustChangePassword: false, isCompleted: true },
          },
        },
      });
      userIds.push(u.id);
      return u;
    };

    const [
      s1User,
      s2User,
      s3User,
      advisorUser,
      proposalUser,
      deptHeadUser,
      examinerUser,
      superAdminUser,
    ] = await Promise.all([
      makeUser(UserRole.STUDENT, "s1"),
      makeUser(UserRole.STUDENT, "s2"),
      makeUser(UserRole.STUDENT, "s3"),
      makeUser(UserRole.ADVISOR, "adv"),
      makeUser(UserRole.PROPOSAL_COMMITTEE, "prop"),
      makeUser(UserRole.DEPARTMENT_HEAD, "head"),
      makeUser(UserRole.EXAMINER_COMMITTEE, "exam"),
      makeUser(UserRole.SUPER_ADMIN, "admin"),
    ]);

    student1UserId = s1User.id;
    examinerUserId = examinerUser.id;

    const [s1, s2, s3, adv] = await Promise.all([
      prisma.student.create({ data: { userId: s1User.id } }),
      prisma.student.create({ data: { userId: s2User.id } }),
      prisma.student.create({ data: { userId: s3User.id } }),
      prisma.advisor.create({ data: { userId: advisorUser.id } }),
    ]);

    student1ProfileId = s1.id;
    student2ProfileId = s2.id;
    student3ProfileId = s3.id;
    advisorProfileId = adv.id;

    const cycle = await prisma.academicCycle.create({
      data: {
        name: `M8 E2E Cycle ${suffix}`,
        startDate: new Date("2026-09-01T00:00:00Z"),
        endDate: new Date("2027-07-31T00:00:00Z"),
      },
    });
    cycleId = cycle.id;

    const [eligibleGroup, ineligibleGroup] = await Promise.all([
      prisma.projectGroup.create({
        data: { name: `M8 Eligible ${suffix}`, academicCycleId: cycleId },
      }),
      prisma.projectGroup.create({
        data: { name: `M8 Ineligible ${suffix}`, academicCycleId: cycleId },
      }),
    ]);
    eligibleGroupId = eligibleGroup.id;
    ineligibleGroupId = ineligibleGroup.id;

    await prisma.groupMember.createMany({
      data: [
        {
          groupId: eligibleGroupId,
          studentId: student1ProfileId,
          academicCycleId: cycleId,
          isLeader: true,
        },
        {
          groupId: eligibleGroupId,
          studentId: student2ProfileId,
          academicCycleId: cycleId,
          isLeader: false,
        },
        {
          groupId: eligibleGroupId,
          studentId: student3ProfileId,
          academicCycleId: cycleId,
          isLeader: false,
        },
      ],
    });

    await prisma.advisorAssignment.create({
      data: { groupId: eligibleGroupId, advisorId: advisorProfileId },
    });

    const round = await prisma.titleSubmissionRound.create({
      data: {
        groupId: eligibleGroupId,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: s1User.id,
        submittedById: s1User.id,
        submittedAt: new Date(),
        titles: {
          create: [
            {
              slotIndex: 1,
              title: `Approved System ${suffix}`,
              normalizedTitle: `approved system ${suffix}`,
              description: "End-to-end approved project",
              status: ProjectTitleStatus.APPROVED,
            },
            {
              slotIndex: 2,
              title: `Alt One ${suffix}`,
              normalizedTitle: `alt one ${suffix}`,
              description: "Alt 1",
              status: ProjectTitleStatus.REJECTED,
            },
            {
              slotIndex: 3,
              title: `Alt Two ${suffix}`,
              normalizedTitle: `alt two ${suffix}`,
              description: "Alt 2",
              status: ProjectTitleStatus.REJECTED,
            },
          ],
        },
      },
      include: { titles: true },
    });

    const approvedTitle = round.titles.find((t) => t.slotIndex === 1)!;
    await prisma.titleDecision.create({
      data: {
        roundId: round.id,
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: approvedTitle.id,
        decidedById: examinerUser.id,
        feedback: "Approved for E2E",
      },
    });

    await prisma.proposal.create({
      data: {
        groupId: eligibleGroupId,
        studentId: s1User.id,
        approvedTitleId: approvedTitle.id,
        status: ProposalStatus.APPROVED,
        approvedAt: new Date(),
      },
    });

    const dir = ensureWorkspaceUploadsDir();
    srsAbsolutePath = path.join(dir, `e2e-srs-${suffix}.pdf`);
    await fs.writeFile(srsAbsolutePath, SAMPLE_PDF);

    const srsDoc = await prisma.projectDocument.create({
      data: {
        groupId: eligibleGroupId,
        type: DocumentType.SRS,
        status: DocumentStatus.SUBMITTED,
        submittedAt: new Date(),
      },
    });
    const srsVer = await prisma.documentVersion.create({
      data: {
        documentId: srsDoc.id,
        versionNumber: 1,
        fileName: "e2e-srs.pdf",
        filePath: toRelativeUploadPath(srsAbsolutePath),
        mimeType: "application/pdf",
        fileSizeBytes: SAMPLE_PDF.length,
        uploadedById: s1User.id,
      },
    });
    await prisma.projectDocument.update({
      where: { id: srsDoc.id },
      data: { currentVersionId: srsVer.id },
    });

    await prisma.repositoryReference.create({
      data: {
        groupId: eligibleGroupId,
        url: "https://github.com/example-org/fypms-e2e-repo",
        isValidated: true,
        registeredById: s1User.id,
      },
    });

    tokens = {
      student: signAccessToken({
        sub: s1User.id,
        username: s1User.username,
        role: UserRole.STUDENT,
      }),
      advisor: signAccessToken({
        sub: advisorUser.id,
        username: advisorUser.username,
        role: UserRole.ADVISOR,
      }),
      proposal: signAccessToken({
        sub: proposalUser.id,
        username: proposalUser.username,
        role: UserRole.PROPOSAL_COMMITTEE,
      }),
      deptHead: signAccessToken({
        sub: deptHeadUser.id,
        username: deptHeadUser.username,
        role: UserRole.DEPARTMENT_HEAD,
      }),
      examiner: signAccessToken({
        sub: examinerUser.id,
        username: examinerUser.username,
        role: UserRole.EXAMINER_COMMITTEE,
      }),
      superAdmin: signAccessToken({
        sub: superAdminUser.id,
        username: superAdminUser.username,
        role: UserRole.SUPER_ADMIN,
      }),
    };
  });

  afterAll(async () => {
    await safeDeleteAbsoluteFile(srsAbsolutePath);
    if (cycleId) {
      await prisma.auditLog.deleteMany({
        where: { actorId: { in: userIds } },
      });
      await prisma.defenseRecord.deleteMany({
        where: { academicCycleId: cycleId },
      });
      await prisma.repositoryReference.deleteMany({
        where: { groupId: { in: [eligibleGroupId, ineligibleGroupId] } },
      });
      await prisma.projectDocument.deleteMany({
        where: { groupId: { in: [eligibleGroupId, ineligibleGroupId] } },
      });
      await prisma.proposal.deleteMany({
        where: { groupId: { in: [eligibleGroupId, ineligibleGroupId] } },
      });
      await prisma.titleDecision.deleteMany({
        where: { round: { groupId: { in: [eligibleGroupId, ineligibleGroupId] } } },
      });
      await prisma.titleSubmissionRound.deleteMany({
        where: { groupId: { in: [eligibleGroupId, ineligibleGroupId] } },
      });
      await prisma.advisorAssignment.deleteMany({
        where: { groupId: { in: [eligibleGroupId, ineligibleGroupId] } },
      });
      await prisma.groupMember.deleteMany({
        where: { academicCycleId: cycleId },
      });
      await prisma.projectGroup.deleteMany({
        where: { academicCycleId: cycleId },
      });
      await prisma.academicCycle.deleteMany({ where: { id: cycleId } });
      await prisma.student.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.advisor.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  test("enforces RBAC, completes full defense + 30/30/20/20 grading lifecycle, and exports Module 10 contract", async () => {
    // 1. Unauthorized roles cannot access defense endpoints
    for (const deniedToken of [
      tokens.student,
      tokens.advisor,
      tokens.proposal,
      tokens.superAdmin,
    ]) {
      const res = await apiReq(baseUrl, "/", {
        method: "GET",
        token: deniedToken,
      });
      expect(res.status).toBe(403);
    }

    // 2. Group without approved title cannot have a defense created
    const badCreate = await apiReq(baseUrl, "/", {
      method: "POST",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId: ineligibleGroupId }),
    });
    expect(badCreate.status).toBe(400);

    // 3. Eligible groups list contains our eligible group
    const eligRes = await apiReq(baseUrl, "/eligible-groups?onlyWithoutDefense=true", {
      method: "GET",
      token: tokens.deptHead,
    });
    expect(eligRes.status).toBe(200);
    const eligBody = (await eligRes.json()) as {
      data: Array<{ groupId: string; srsStatus: string | null; hasRepository: boolean }>;
    };
    const foundElig = eligBody.data.find((g) => g.groupId === eligibleGroupId);
    expect(foundElig).toBeDefined();
    expect(foundElig?.srsStatus).toBe("SUBMITTED");
    expect(foundElig?.hasRepository).toBe(true);

    // 4. Create defense record (initializes DRAFT grades for all 3 members)
    const createRes = await apiReq(baseUrl, "/", {
      method: "POST",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        groupId: eligibleGroupId,
        venue: "Engineering Hall 302",
        defenseDate: "2026-12-20T09:00:00.000Z",
      }),
    });
    expect(createRes.status).toBe(201);
    const createBody = (await createRes.json()) as {
      data: {
        defense: {
          id: string;
          status: DefenseStatus;
          grades: Array<{ studentProfileId: string; gradeVersion: number; status: GradeStatus }>;
          materials: {
            approvedTitle: { title: string } | null;
            proposal: { status: string } | null;
            srsDocument: { fileName: string } | null;
            repository: { url: string } | null;
          };
        };
      };
    };
    const defenseId = createBody.data.defense.id;
    expect(createBody.data.defense.status).toBe(DefenseStatus.SCHEDULED);
    expect(createBody.data.defense.grades).toHaveLength(3);
    expect(createBody.data.defense.materials.proposal?.status).toBe("APPROVED");
    expect(createBody.data.defense.materials.srsDocument?.fileName).toBe("e2e-srs.pdf");
    expect(createBody.data.defense.materials.repository?.url).toBe(
      "https://github.com/example-org/fypms-e2e-repo",
    );

    // 5. Duplicate active defense is rejected with 409
    const dupRes = await apiReq(baseUrl, "/", {
      method: "POST",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId: eligibleGroupId }),
    });
    expect(dupRes.status).toBe(409);

    // 6. Examiner downloads SRS material PDF
    const srsRes = await apiReq(baseUrl, `/${defenseId}/materials/srs?download=true`, {
      method: "GET",
      token: tokens.examiner,
    });
    expect(srsRes.status).toBe(200);
    expect(srsRes.headers.get("content-type")).toContain("application/pdf");

    // 7. Department Head can update schedule/venue but CANNOT save or submit grades
    const patchRes = await apiReq(baseUrl, `/${defenseId}`, {
      method: "PATCH",
      token: tokens.deptHead,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ venue: "Main Auditorium" }),
    });
    expect(patchRes.status).toBe(200);

    const deptHeadGradeAttempt = await apiReq(baseUrl, `/${defenseId}/grades`, {
      method: "PUT",
      token: tokens.deptHead,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [{ studentId: student1ProfileId, documentationMark: 25 }],
      }),
    });
    expect(deptHeadGradeAttempt.status).toBe(403);

    // 8. Out-of-bounds score (>30) is rejected with 400
    const invalidMarkRes = await apiReq(baseUrl, `/${defenseId}/grades`, {
      method: "PUT",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [{ studentId: student1ProfileId, documentationMark: 31 }],
      }),
    });
    expect(invalidMarkRes.status).toBe(400);

    // 9. Save draft grades (including 0 mark) & verify version increments + IN_PROGRESS transition
    const draftRes = await apiReq(baseUrl, `/${defenseId}/grades`, {
      method: "PUT",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          {
            studentId: student1ProfileId,
            expectedVersion: 1,
            documentationMark: 27,
            implementationMark: 28,
            proposalMark: 18,
            individualMark: 0,
            comments: "Draft check",
          },
        ],
      }),
    });
    expect(draftRes.status).toBe(200);
    const draftBody = (await draftRes.json()) as {
      data: { defense: { status: DefenseStatus } };
    };
    expect(draftBody.data.defense.status).toBe(DefenseStatus.IN_PROGRESS);

    // 10. Stale optimistic concurrency expectedVersion=1 returns 409 Conflict
    const staleRes = await apiReq(baseUrl, `/${defenseId}/grades`, {
      method: "PUT",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          {
            studentId: student1ProfileId,
            expectedVersion: 1,
            documentationMark: 26,
          },
        ],
      }),
    });
    expect(staleRes.status).toBe(409);

    // 11. Submit final grades for all 3 members -> completes defense & locks grades
    const submitRes = await apiReq(baseUrl, `/${defenseId}/grades/submit`, {
      method: "POST",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [
          {
            studentId: student1ProfileId,
            expectedVersion: 2,
            documentationMark: 27,
            implementationMark: 28,
            proposalMark: 18,
            individualMark: 19,
            comments: "Strong leadership and architecture",
          },
          {
            studentId: student2ProfileId,
            expectedVersion: 1,
            documentationMark: 27,
            implementationMark: 28,
            proposalMark: 18,
            individualMark: 17.5,
            comments: "Solid backend contribution",
          },
          {
            studentId: student3ProfileId,
            expectedVersion: 1,
            documentationMark: 27,
            implementationMark: 28,
            proposalMark: 18,
            individualMark: 16,
            comments: "Good testing and docs",
          },
        ],
      }),
    });
    expect(submitRes.status).toBe(200);
    const submitBody = (await submitRes.json()) as {
      data: {
        defense: {
          status: DefenseStatus;
          submittedGradesCount: number;
          grades: Array<{
            studentProfileId: string;
            status: GradeStatus;
            calculatedTotal: number | null;
          }>;
        };
      };
    };
    expect(submitBody.data.defense.status).toBe(DefenseStatus.COMPLETED);
    expect(submitBody.data.defense.submittedGradesCount).toBe(3);
    const s1Grade = submitBody.data.defense.grades.find(
      (g) => g.studentProfileId === student1ProfileId,
    );
    expect(s1Grade?.status).toBe(GradeStatus.SUBMITTED);
    expect(s1Grade?.calculatedTotal).toBe(92);

    // 12. Locked submitted grades cannot be edited
    const editLockedRes = await apiReq(baseUrl, `/${defenseId}/grades`, {
      method: "PUT",
      token: tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grades: [{ studentId: student1ProfileId, documentationMark: 30 }],
      }),
    });
    expect(editLockedRes.status).toBe(409);

    // 13. History endpoint & AuditLog entries are recorded
    const historyRes = await apiReq(baseUrl, `/${defenseId}/history`, {
      method: "GET",
      token: tokens.examiner,
    });
    expect(historyRes.status).toBe(200);
    const historyBody = (await historyRes.json()) as {
      data: { history: Array<{ action: DefenseHistoryAction }> };
    };
    const actions = historyBody.data.history.map((h) => h.action);
    expect(actions).toContain(DefenseHistoryAction.DEFENSE_CREATED);
    expect(actions).toContain(DefenseHistoryAction.DEFENSE_UPDATED);
    expect(actions).toContain(DefenseHistoryAction.GRADE_DRAFT_SAVED);
    expect(actions).toContain(DefenseHistoryAction.GRADE_SUBMITTED);
    expect(actions).toContain(DefenseHistoryAction.DEFENSE_COMPLETED);

    // 14. Module 10 grading contract endpoint and in-process service return matching data
    const contractRes = await apiReq(baseUrl, `/${defenseId}/grading-contract`, {
      method: "GET",
      token: tokens.examiner,
    });
    expect(contractRes.status).toBe(200);
    const contractBody = (await contractRes.json()) as {
      data: {
        grades: Array<{
          studentId: string;
          examinerId: string;
          documentationMark: number;
          implementationMark: number;
          proposalMark: number;
          individualMark: number;
          gradingStatus: string;
        }>;
      };
    };
    expect(contractBody.data.grades).toHaveLength(3);
    const s1Contract = contractBody.data.grades.find(
      (g) => g.studentId === student1UserId,
    );
    expect(s1Contract).toMatchObject({
      studentId: student1UserId,
      examinerId: examinerUserId,
      documentationMark: 27,
      implementationMark: 28,
      proposalMark: 18,
      individualMark: 19,
      gradingStatus: "SUBMITTED",
    });

    const serviceContract =
      await defenseContractService.getGradingInputsByDefenseId(defenseId);
    expect(serviceContract).toHaveLength(3);
  });
});
