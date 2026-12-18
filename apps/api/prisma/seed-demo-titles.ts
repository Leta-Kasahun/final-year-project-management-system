import { promises as fs } from "node:fs";
import path from "node:path";
import {
  ProjectTitleStatus,
  TitleDecisionType,
  TitleRoundStatus,
  UserRole,
  type PrismaClient,
} from "../src/generated/prisma/client.js";
import { normalizeTitleText } from "../src/modules/project-title-managment-examination/schemas/index.js";
import {
  ensureTitleUploadsDir,
  hashPassword,
  toRelativeUploadPath,
} from "../src/shared/index.js";

function escapePdfText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildReadablePdfBuffer(heading: string, subtitle: string): Buffer {
  const streamContent = [
    "BT",
    "/F1 16 Tf",
    "50 740 Td",
    `(${escapePdfText(heading)}) Tj`,
    "/F1 11 Tf",
    "0 -28 Td",
    `(${escapePdfText(subtitle)}) Tj`,
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "ascii")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "ascii"));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, "ascii");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "ascii");
}

export async function writeDemoPdf(
  filenameKey: string,
  title: string,
  subtitle: string,
) {
  const dir = ensureTitleUploadsDir();
  const absPath = path.join(dir, filenameKey);
  const buffer = buildReadablePdfBuffer(title, subtitle);
  await fs.writeFile(absPath, buffer);
  return {
    filePath: toRelativeUploadPath(absPath),
    fileSizeBytes: buffer.length,
  };
}

const DEMO_STUDENTS = [
  { firstName: "Meron", lastName: "Tadesse", username: "student2", studentId: "UGR/1002/14" },
  { firstName: "Biniyam", lastName: "Hailu", username: "student3", studentId: "UGR/1003/14" },
  { firstName: "Hanna", lastName: "Girma", username: "student4", studentId: "UGR/1004/14" },
  { firstName: "Yonas", lastName: "Bekele", username: "student5", studentId: "UGR/1005/14" },
  { firstName: "Selamawit", lastName: "Tesfaye", username: "student6", studentId: "UGR/1006/14" },
  { firstName: "Natnael", lastName: "Mekonnen", username: "student7", studentId: "UGR/1007/14" },
  { firstName: "Rahel", lastName: "Solomon", username: "student8", studentId: "UGR/1008/14" },
  { firstName: "Samuel", lastName: "Alemu", username: "student9", studentId: "UGR/1009/14" },
] as const;

export async function seedDemoTitleWorkflow(prisma: PrismaClient): Promise<void> {
  const studentPasswordHash = await hashPassword("Student@1234");

  for (const demo of DEMO_STUDENTS) {
    const user = await prisma.user.upsert({
      where: { username: demo.username },
      update: {},
      create: {
        firstName: demo.firstName,
        lastName: demo.lastName,
        username: demo.username,
        email: `${demo.username}@fypms.local`,
        studentId: demo.studentId,
        passwordHash: studentPasswordHash,
        role: UserRole.STUDENT,
        isActive: true,
        firstLoginSetup: {
          create: {
            isCompleted: true,
            mustChangePassword: false,
            completedAt: new Date(),
          },
        },
      },
    });
    await prisma.student.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }

  let cycle = await prisma.academicCycle.findFirst({
    where: { name: "2026/2027 Academic Year" },
  });
  if (!cycle) {
    cycle = await prisma.academicCycle.create({
      data: {
        name: "2026/2027 Academic Year",
        startDate: new Date("2026-09-01T00:00:00Z"),
        endDate: new Date("2027-07-31T23:59:59Z"),
      },
    });
  }

  const advisorUser = await prisma.user.findUniqueOrThrow({
    where: { username: "advisor1" },
    include: { advisorProfile: true },
  });
  const examinerUser = await prisma.user.findUniqueOrThrow({
    where: { username: "examiner1" },
  });
  const advisorId = advisorUser.advisorProfile!.id;

  const studentUsernames = ["student1", ...DEMO_STUDENTS.map((s) => s.username)];
  const studentUsers = await prisma.user.findMany({
    where: { username: { in: studentUsernames } },
    include: { studentProfile: true },
  });
  const studentByUsername = new Map(
    studentUsers.map((u) => [u.username, u] as const),
  );

  for (const u of studentUsers) {
    if (!u.studentProfile) continue;
    await prisma.studentRegistration.upsert({
      where: {
        studentId_cycleId: { studentId: u.studentProfile.id, cycleId: cycle.id },
      },
      update: {},
      create: { studentId: u.studentProfile.id, cycleId: cycle.id },
    });
  }

  const ensureGroup = async (
    name: string,
    memberUsernames: readonly [string, ...string[]],
  ) => {
    let group = await prisma.projectGroup.findFirst({
      where: { name, academicCycleId: cycle.id },
    });
    if (!group) {
      group = await prisma.projectGroup.create({
        data: { name, academicCycleId: cycle.id },
      });
    }

    for (const [idx, uname] of memberUsernames.entries()) {
      const st = studentByUsername.get(uname)?.studentProfile;
      if (!st) continue;
      const exists = await prisma.groupMember.findFirst({
        where: { groupId: group.id, studentId: st.id, leftAt: null },
      });
      if (!exists) {
        await prisma.groupMember.create({
          data: {
            groupId: group.id,
            studentId: st.id,
            academicCycleId: cycle.id,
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
        data: { groupId: group.id, advisorId },
      });
    }

    return group;
  };

  const alpha = await ensureGroup("Group Alpha (SE-G1)", ["student1", "student2", "student3"]);
  const beta = await ensureGroup("Group Beta (SE-G2)", ["student4", "student5", "student6"]);
  const gamma = await ensureGroup("Group Gamma (SE-G3)", ["student7", "student8", "student9"]);

  // Group Alpha: Round 1 ALL_REJECTED + Round 2 DRAFT (student1 is leader)
  if ((await prisma.titleSubmissionRound.count({ where: { groupId: alpha.id } })) === 0) {
    const leaderId = studentByUsername.get("student1")!.id;
    const files = await Promise.all([
      writeDemoPdf("demo-alpha-r1-1.pdf", "Simple Campus Notice Board", "Demo Concept Paper - Group Alpha R1 #1"),
      writeDemoPdf("demo-alpha-r1-2.pdf", "Static Library Book Catalog", "Demo Concept Paper - Group Alpha R1 #2"),
      writeDemoPdf("demo-alpha-r1-3.pdf", "Manual Attendance Sheet Tracker", "Demo Concept Paper - Group Alpha R1 #3"),
      writeDemoPdf("demo-alpha-r2-1.pdf", "AI-Assisted Academic Advising Platform", "Demo Concept Paper - Group Alpha R2 #1"),
      writeDemoPdf("demo-alpha-r2-2.pdf", "Smart Lab Equipment Reservation Tracker", "Demo Concept Paper - Group Alpha R2 #2"),
    ]);

    const r1 = await prisma.titleSubmissionRound.create({
      data: {
        groupId: alpha.id,
        roundNumber: 1,
        status: TitleRoundStatus.ALL_REJECTED,
        createdById: leaderId,
        submittedById: leaderId,
        submittedAt: new Date(Date.now() - 3 * 86_400_000),
        titles: {
          create: [
            {
              slotIndex: 1,
              title: "Simple Campus Notice Board",
              normalizedTitle: normalizeTitleText("Simple Campus Notice Board"),
              description: "Basic notice posting website for department announcements.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Too trivial for a final year project scope.",
              fileName: "notice-board-concept.pdf",
              filePath: files[0]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[0]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 2,
              title: "Static Library Book Catalog",
              normalizedTitle: normalizeTitleText("Static Library Book Catalog"),
              description: "Searchable listing of department reference books.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Already implemented in existing library software.",
              fileName: "library-catalog-concept.pdf",
              filePath: files[1]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[1]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 3,
              title: "Manual Attendance Sheet Tracker",
              normalizedTitle: normalizeTitleText("Manual Attendance Sheet Tracker"),
              description: "Form-based attendance recording tool for instructors.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Insufficient technical novelty.",
              fileName: "attendance-tracker-concept.pdf",
              filePath: files[2]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[2]!.fileSizeBytes,
              uploadedById: leaderId,
            },
          ],
        },
      },
    });

    await prisma.titleDecision.create({
      data: {
        roundId: r1.id,
        decisionType: TitleDecisionType.REJECTED_ALL,
        feedback: "All three titles lack sufficient engineering depth. Submit Round 2 with stronger problem statements.",
        decidedById: examinerUser.id,
        decidedAt: new Date(Date.now() - 2 * 86_400_000),
      },
    });

    await prisma.titleSubmissionRound.create({
      data: {
        groupId: alpha.id,
        roundNumber: 2,
        status: TitleRoundStatus.DRAFT,
        createdById: leaderId,
        titles: {
          create: [
            {
              slotIndex: 1,
              title: "AI-Assisted Academic Advising Platform",
              normalizedTitle: normalizeTitleText("AI-Assisted Academic Advising Platform"),
              description: "Course prerequisite planner and degree-audit assistant for undergraduate advisors.",
              fileName: "academic-advising-concept.pdf",
              filePath: files[3]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[3]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 2,
              title: "Smart Lab Equipment Reservation Tracker",
              normalizedTitle: normalizeTitleText("Smart Lab Equipment Reservation Tracker"),
              description: "QR-based lab asset check-in/out, calibration logs, and conflict scheduling.",
              fileName: "lab-equipment-concept.pdf",
              filePath: files[4]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[4]!.fileSizeBytes,
              uploadedById: leaderId,
            },
          ],
        },
      },
    });
  }

  // Group Beta: Round 1 SUBMITTED (awaiting Examiner examination)
  if ((await prisma.titleSubmissionRound.count({ where: { groupId: beta.id } })) === 0) {
    const leaderId = studentByUsername.get("student4")!.id;
    const files = await Promise.all([
      writeDemoPdf("demo-beta-r1-1.pdf", "Distributed Campus Microgrid Monitor", "Demo Concept Paper - Group Beta #1"),
      writeDemoPdf("demo-beta-r1-2.pdf", "Automated Exam Timetable Resolver", "Demo Concept Paper - Group Beta #2"),
      writeDemoPdf("demo-beta-r1-3.pdf", "University Shuttle Tracking System", "Demo Concept Paper - Group Beta #3"),
    ]);

    await prisma.titleSubmissionRound.create({
      data: {
        groupId: beta.id,
        roundNumber: 1,
        status: TitleRoundStatus.SUBMITTED,
        createdById: leaderId,
        submittedById: leaderId,
        submittedAt: new Date(Date.now() - 86_400_000),
        titles: {
          create: [
            {
              slotIndex: 1,
              title: "Distributed Campus Microgrid Monitor",
              normalizedTitle: normalizeTitleText("Distributed Campus Microgrid Monitor"),
              description: "Real-time solar telemetry dashboard and load anomaly alerts for campus buildings.",
              fileName: "microgrid-monitor.pdf",
              filePath: files[0]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[0]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 2,
              title: "Automated Exam Timetable Resolver",
              normalizedTitle: normalizeTitleText("Automated Exam Timetable Resolver"),
              description: "Constraint-based exam scheduling engine minimizing student clashes and room idle time.",
              fileName: "exam-timetable-resolver.pdf",
              filePath: files[1]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[1]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 3,
              title: "University Shuttle Tracking System",
              normalizedTitle: normalizeTitleText("University Shuttle Tracking System"),
              description: "Live GPS route ETA prediction and capacity alerts for multi-campus shuttles.",
              fileName: "shuttle-tracking.pdf",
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

  // Group Gamma: Round 1 APPROVED_TITLE_SELECTED (Slot 2 approved)
  if ((await prisma.titleSubmissionRound.count({ where: { groupId: gamma.id } })) === 0) {
    const leaderId = studentByUsername.get("student7")!.id;
    const files = await Promise.all([
      writeDemoPdf("demo-gamma-r1-1.pdf", "Generic Online Quiz Portal", "Demo Concept Paper - Group Gamma #1"),
      writeDemoPdf("demo-gamma-r1-2.pdf", "Final Year Project & Defense Management System", "Demo Concept Paper - Group Gamma #2"),
      writeDemoPdf("demo-gamma-r1-3.pdf", "Peer Study Note Marketplace", "Demo Concept Paper - Group Gamma #3"),
    ]);

    const gammaRound = await prisma.titleSubmissionRound.create({
      data: {
        groupId: gamma.id,
        roundNumber: 1,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        createdById: leaderId,
        submittedById: leaderId,
        submittedAt: new Date(Date.now() - 5 * 86_400_000),
        titles: {
          create: [
            {
              slotIndex: 1,
              title: "Generic Online Quiz Portal",
              normalizedTitle: normalizeTitleText("Generic Online Quiz Portal"),
              description: "Multiple-choice quiz runner for classroom practice.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Scope is too narrow compared to Option 2.",
              fileName: "quiz-portal.pdf",
              filePath: files[0]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[0]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 2,
              title: "Final Year Project & Defense Management System",
              normalizedTitle: normalizeTitleText("Final Year Project & Defense Management System"),
              description: "End-to-end department workflow for titles, proposals, weekly supervision, and defense grading.",
              status: ProjectTitleStatus.APPROVED,
              reviewComment: "Strong real-world department fit and clear multi-role architecture.",
              fileName: "fypms-concept-paper.pdf",
              filePath: files[1]!.filePath,
              mimeType: "application/pdf",
              fileSizeBytes: files[1]!.fileSizeBytes,
              uploadedById: leaderId,
            },
            {
              slotIndex: 3,
              title: "Peer Study Note Marketplace",
              normalizedTitle: normalizeTitleText("Peer Study Note Marketplace"),
              description: "Student document sharing and rating board.",
              status: ProjectTitleStatus.REJECTED,
              reviewComment: "Outside current departmental research priorities.",
              fileName: "note-marketplace.pdf",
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

    const approvedTitle = gammaRound.titles.find((t) => t.slotIndex === 2)!;
    await prisma.titleDecision.create({
      data: {
        roundId: gammaRound.id,
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: approvedTitle.id,
        feedback: "Option 2 approved. Proceed to Proposal preparation.",
        decidedById: examinerUser.id,
        decidedAt: new Date(Date.now() - 4 * 86_400_000),
      },
    });
  }

  console.log("Seeded Module 3 demo groups, title rounds, decisions, and sample PDFs.");
}
