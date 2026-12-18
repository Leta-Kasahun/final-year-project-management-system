import {
  ProjectTitleStatus,
  TitleDecisionType,
  TitleRoundStatus,
  UserRole,
  type PrismaClient,
} from "../src/generated/prisma/client.js";
import { normalizeTitleText } from "../src/modules/project-title-managment-examination/schemas/index.js";
import { hashPassword } from "../src/shared/index.js";
import { writeDemoPdf } from "./seed-demo-titles.js";

const EXTRA_STAFF = [
  {
    firstName: "Tigist",
    lastName: "Bekele",
    username: "advisor2",
    email: "advisor2@fypms.local",
    password: "Advisor@1234",
    role: UserRole.ADVISOR,
  },
  {
    firstName: "Dawit",
    lastName: "Committee",
    username: "proposal2",
    email: "proposal2@fypms.local",
    password: "Proposal@1234",
    role: UserRole.PROPOSAL_COMMITTEE,
  },
] as const;

const EXTRA_STUDENTS = [
  { firstName: "Elias", lastName: "Tadesse", username: "student10", studentId: "UGR/1010/14" },
  { firstName: "Lidya", lastName: "Mulugeta", username: "student11", studentId: "UGR/1011/14" },
  { firstName: "Yohannes", lastName: "Kebede", username: "student12", studentId: "UGR/1012/14" },
  { firstName: "Bethelhem", lastName: "Assefa", username: "student13", studentId: "UGR/1013/14" },
  { firstName: "Bereket", lastName: "Desta", username: "student14", studentId: "UGR/1014/14" },
  { firstName: "Mekdes", lastName: "Girma", username: "student15", studentId: "UGR/1015/14" },
  { firstName: "Nahom", lastName: "Solomon", username: "student16", studentId: "UGR/1016/14" },
  { firstName: "Tsion", lastName: "Worku", username: "student17", studentId: "UGR/1017/14" },
  { firstName: "Robel", lastName: "Haile", username: "student18", studentId: "UGR/1018/14" },
  { firstName: "Selam", lastName: "Teshome", username: "student19", studentId: "UGR/1019/14" },
  { firstName: "Dawit", lastName: "Mamo", username: "student20", studentId: "UGR/1020/14" },
] as const;

async function ensureCompletedUser(
  prisma: PrismaClient,
  input: {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    studentId?: string;
    passwordHash: string;
    role: UserRole;
  },
) {
  const user = await prisma.user.upsert({
    where: { username: input.username },
    update: {},
    create: {
      firstName: input.firstName,
      lastName: input.lastName,
      username: input.username,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      isActive: true,
      ...(input.studentId !== undefined ? { studentId: input.studentId } : {}),
      firstLoginSetup: {
        create: {
          isCompleted: true,
          mustChangePassword: false,
          completedAt: new Date(),
        },
      },
    },
  });

  if (user.role === UserRole.STUDENT) {
    await prisma.student.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }
  if (user.role === UserRole.ADVISOR) {
    await prisma.advisor.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }
  return user;
}

export async function seedDemoModule4Prerequisites(
  prisma: PrismaClient,
): Promise<void> {
  for (const staff of EXTRA_STAFF) {
    await ensureCompletedUser(prisma, {
      ...staff,
      passwordHash: await hashPassword(staff.password),
    });
  }

  const studentPasswordHash = await hashPassword("Student@1234");
  for (const student of EXTRA_STUDENTS) {
    await ensureCompletedUser(prisma, {
      ...student,
      email: `${student.username}@fypms.local`,
      passwordHash: studentPasswordHash,
      role: UserRole.STUDENT,
    });
  }

  // Ensure both historical and active academic cycles exist for Module 2
  const pastCycle = await prisma.academicCycle.findFirst({
    where: { name: "2025/2026 Academic Year" },
  });
  if (!pastCycle) {
    await prisma.academicCycle.create({
      data: {
        name: "2025/2026 Academic Year",
        startDate: new Date("2025-09-01T00:00:00Z"),
        endDate: new Date("2026-07-31T23:59:59Z"),
      },
    });
  }

  const activeCycle = await prisma.academicCycle.findFirstOrThrow({
    where: { name: "2026/2027 Academic Year" },
  });

  const advisor1 = await prisma.user.findUniqueOrThrow({
    where: { username: "advisor1" },
    include: { advisorProfile: true },
  });
  const advisor2 = await prisma.user.findUniqueOrThrow({
    where: { username: "advisor2" },
    include: { advisorProfile: true },
  });
  const examiner1 = await prisma.user.findUniqueOrThrow({
    where: { username: "examiner1" },
  });

  const extraUsers = await prisma.user.findMany({
    where: { username: { in: EXTRA_STUDENTS.map((s) => s.username) } },
    include: { studentProfile: true },
  });
  const byUsername = new Map(extraUsers.map((u) => [u.username, u] as const));

  for (const u of extraUsers) {
    if (!u.studentProfile) continue;
    await prisma.studentRegistration.upsert({
      where: {
        studentId_cycleId: {
          studentId: u.studentProfile.id,
          cycleId: activeCycle.id,
        },
      },
      update: {},
      create: { studentId: u.studentProfile.id, cycleId: activeCycle.id },
    });
  }

  const ensureGroup = async (
    name: string,
    memberUsernames: readonly [string, ...string[]],
    advisorProfileId: string,
  ) => {
    let group = await prisma.projectGroup.findFirst({
      where: { name, academicCycleId: activeCycle.id },
    });
    if (!group) {
      group = await prisma.projectGroup.create({
        data: { name, academicCycleId: activeCycle.id },
      });
    }

    for (const [idx, uname] of memberUsernames.entries()) {
      const profileId = byUsername.get(uname)?.studentProfile?.id;
      if (!profileId) continue;
      const existing = await prisma.groupMember.findFirst({
        where: { groupId: group.id, studentId: profileId, leftAt: null },
      });
      if (!existing) {
        await prisma.groupMember.create({
          data: {
            groupId: group.id,
            studentId: profileId,
            academicCycleId: activeCycle.id,
            isLeader: idx === 0,
          },
        });
      }
    }

    const activeAdvisor = await prisma.advisorAssignment.findFirst({
      where: { groupId: group.id, endedAt: null },
    });
    if (!activeAdvisor) {
      await prisma.advisorAssignment.create({
        data: { groupId: group.id, advisorId: advisorProfileId },
      });
    }
    return group;
  };

  const advisor1Id = advisor1.advisorProfile!.id;
  const advisor2Id = advisor2.advisorProfile!.id;
  const delta = await ensureGroup(
    "Group Delta (SE-G4)",
    ["student10", "student11", "student12"],
    advisor2Id,
  );
  const epsilon = await ensureGroup(
    "Group Epsilon (SE-G5)",
    ["student13", "student14", "student15"],
    advisor2Id,
  );
  const zeta = await ensureGroup(
    "Group Zeta (SE-G6)",
    ["student18", "student19", "student20"],
    advisor1Id,
  );

  // Group Delta: Round 1 UNDER_REVIEW (ready for Examiner to finalize title decision)
  if ((await prisma.titleSubmissionRound.count({ where: { groupId: delta.id } })) === 0) {
    const leaderId = byUsername.get("student10")!.id;
    const files = await Promise.all([
      writeDemoPdf("demo-delta-r1-1.pdf", "Blockchain Academic Credential Vault", "Demo Concept Paper - Group Delta #1"),
      writeDemoPdf("demo-delta-r1-2.pdf", "Adaptive E-Learning Accessibility Engine", "Demo Concept Paper - Group Delta #2"),
      writeDemoPdf("demo-delta-r1-3.pdf", "Campus Waste & Recycling Route Planner", "Demo Concept Paper - Group Delta #3"),
    ]);

    await prisma.titleSubmissionRound.create({
      data: {
        groupId: delta.id,
        roundNumber: 1,
        status: TitleRoundStatus.UNDER_REVIEW,
        createdById: leaderId,
        submittedById: leaderId,
        submittedAt: new Date(Date.now() - 2 * 86_400_000),
        titles: {
          create: [
            {
              slotIndex: 1,
              title: "Blockchain Academic Credential Vault",
              normalizedTitle: normalizeTitleText("Blockchain Academic Credential Vault"),
              description: "Tamper-evident transcript and degree verification ledger for registrar offices.",
              fileName: "credential-vault-concept.pdf",
              filePath: files[0]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[0]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 2,
              title: "Adaptive E-Learning Accessibility Engine",
              normalizedTitle: normalizeTitleText("Adaptive E-Learning Accessibility Engine"),
              description: "Screen-reader-first lecture captioning and personalized study pace planner.",
              fileName: "adaptive-elearning-concept.pdf",
              filePath: files[1]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[1]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 3,
              title: "Campus Waste & Recycling Route Planner",
              normalizedTitle: normalizeTitleText("Campus Waste & Recycling Route Planner"),
              description: "Fill-level telemetry and collection route optimizer for campus facilities.",
              fileName: "waste-route-planner-concept.pdf",
              filePath: files[2]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[2]!.fileSizeBytes,
              uploadedById: leaderId,
            },
          ],
        },
      },
    });
  }

  // Group Epsilon: Round 1 APPROVED_TITLE_SELECTED (Slot 1 approved — ready for Module 4 proposal submission)
  if ((await prisma.titleSubmissionRound.count({ where: { groupId: epsilon.id } })) === 0) {
    const leaderId = byUsername.get("student13")!.id;
    const files = await Promise.all([
      writeDemoPdf("demo-epsilon-r1-1.pdf", "Smart Campus Energy & Microgrid Optimizer", "Demo Concept Paper - Group Epsilon #1"),
      writeDemoPdf("demo-epsilon-r1-2.pdf", "Offline-First Clinic Triage Assistant", "Demo Concept Paper - Group Epsilon #2"),
      writeDemoPdf("demo-epsilon-r1-3.pdf", "Automated Thesis Formatting Validator", "Demo Concept Paper - Group Epsilon #3"),
    ]);

    const epsilonRound = await prisma.titleSubmissionRound.create({
      data: {
        groupId: epsilon.id,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: leaderId,
        submittedById: leaderId,
        submittedAt: new Date(Date.now() - 6 * 86_400_000),
        titles: {
          create: [
            {
              slotIndex: 1,
              title: "Smart Campus Energy & Microgrid Optimizer",
              normalizedTitle: normalizeTitleText("Smart Campus Energy & Microgrid Optimizer"),
              description: "Load forecasting and solar battery dispatch controller for university buildings.",
              status: ProjectTitleStatus.APPROVED,
              reviewComment: "Well-defined engineering scope and clear evaluation metrics.",
              fileName: "smart-microgrid-concept.pdf",
              filePath: files[0]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[0]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 2,
              title: "Offline-First Clinic Triage Assistant",
              normalizedTitle: normalizeTitleText("Offline-First Clinic Triage Assistant"),
              description: "Local-sync patient intake queue for campus health clinics.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Option 1 has stronger technical alignment with the group's background.",
              fileName: "clinic-triage-concept.pdf",
              filePath: files[1]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[1]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 3,
              title: "Automated Thesis Formatting Validator",
              normalizedTitle: normalizeTitleText("Automated Thesis Formatting Validator"),
              description: "Rule-based PDF margin, citation, and section compliance checker.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Smaller scope than Option 1.",
              fileName: "thesis-validator-concept.pdf",
              filePath: files[2]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[2]!.fileSizeBytes,
              uploadedById: leaderId,
            },
          ],
        },
      },
      include: { titles: true },
    });

    const approvedTitle = epsilonRound.titles.find((t) => t.slotIndex === 1)!;
    await prisma.titleDecision.create({
      data: {
        roundId: epsilonRound.id,
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: approvedTitle.id,
        feedback: "Option 1 approved. Group Epsilon may now submit their project proposal.",
        decidedById: examiner1.id,
        decidedAt: new Date(Date.now() - 5 * 86_400_000),
      },
    });
  }

  // Group Zeta: Round 1 APPROVED_TITLE_SELECTED (Slot 2 approved — second ready group for Module 4 testing)
  if ((await prisma.titleSubmissionRound.count({ where: { groupId: zeta.id } })) === 0) {
    const leaderId = byUsername.get("student18")!.id;
    const files = await Promise.all([
      writeDemoPdf("demo-zeta-r1-1.pdf", "Campus Lost & Found Portal", "Demo Concept Paper - Group Zeta #1"),
      writeDemoPdf("demo-zeta-r1-2.pdf", "Intelligent Flood Early-Warning & Telemetry Network", "Demo Concept Paper - Group Zeta #2"),
      writeDemoPdf("demo-zeta-r1-3.pdf", "Department Equipment Inventory App", "Demo Concept Paper - Group Zeta #3"),
    ]);

    const zetaRound = await prisma.titleSubmissionRound.create({
      data: {
        groupId: zeta.id,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: leaderId,
        submittedById: leaderId,
        submittedAt: new Date(Date.now() - 4 * 86_400_000),
        titles: {
          create: [
            {
              slotIndex: 1,
              title: "Campus Lost & Found Portal",
              normalizedTitle: normalizeTitleText("Campus Lost & Found Portal"),
              description: "Web directory for reporting lost items around campus.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Too narrow compared to Option 2.",
              fileName: "lost-found-concept.pdf",
              filePath: files[0]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[0]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 2,
              title: "Intelligent Flood Early-Warning & Telemetry Network",
              normalizedTitle: normalizeTitleText("Intelligent Flood Early-Warning & Telemetry Network"),
              description: "Sensor-driven river-level telemetry, anomaly forecasting, and SMS alert dashboard.",
              status: ProjectTitleStatus.APPROVED,
              reviewComment: "High-impact engineering problem with clear system architecture.",
              fileName: "flood-early-warning-concept.pdf",
              filePath: files[1]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[1]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 3,
              title: "Department Equipment Inventory App",
              normalizedTitle: normalizeTitleText("Department Equipment Inventory App"),
              description: "Asset tracking sheet replacement for lab technicians.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Insufficient technical depth.",
              fileName: "equipment-inventory-concept.pdf",
              filePath: files[2]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[2]!.fileSizeBytes,
              uploadedById: leaderId,
            },
          ],
        },
      },
      include: { titles: true },
    });

    const approvedTitle = zetaRound.titles.find((t) => t.slotIndex === 2)!;
    await prisma.titleDecision.create({
      data: {
        roundId: zetaRound.id,
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: approvedTitle.id,
        feedback: "Option 2 approved. Group Zeta may now submit their project proposal.",
        decidedById: examiner1.id,
        decidedAt: new Date(Date.now() - 3 * 86_400_000),
      },
    });
  }

  console.log("Seeded additional Module 2 & Module 3 demo data for Module 4 testing.");
}
