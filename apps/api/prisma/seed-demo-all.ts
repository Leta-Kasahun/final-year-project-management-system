import { promises as fs } from "node:fs";
import path from "node:path";
import {
  AnnouncementStatus,
  AppealStatus,
  DefenseHistoryAction,
  DefenseStatus,
  DocumentStatus,
  DocumentType,
  GradeComponentType,
  GradeStatus,
  NotificationDeliveryStatus,
  NotificationType,
  ProposalDecision,
  ProposalStatus,
  ResultHistoryAction,
  ResultStatus,
  TitleRoundStatus,
  UserRole,
  WeeklyProgressAssessment,
  WeeklyReportStatus,
  type PrismaClient,
} from "../src/generated/prisma/client.js";
import { AuditAction, AuditEntityType } from "../src/shared/enums/index.js";
import {
  ensureAppealUploadsDir,
  ensureWorkspaceUploadsDir,
  hashPassword,
  toRelativeUploadPath,
} from "../src/shared/utils/index.js";

function escapePdf(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function makePdfBuffer(title: string, body: string): Buffer {
  const stream = [
    "BT",
    "/F1 15 Tf",
    "50 740 Td",
    `(${escapePdf(title)}) Tj`,
    "/F1 11 Tf",
    "0 -26 Td",
    `(${escapePdf(body)}) Tj`,
    "ET",
  ].join("\n");

  const objs = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream, "ascii")} >>\nstream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(out, "ascii"));
    out += obj;
  }
  const xref = Buffer.byteLength(out, "ascii");
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    out += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "ascii");
}

async function writePdfFile(dir: string, filename: string, title: string, body: string) {
  const abs = path.join(dir, filename);
  const buf = makePdfBuffer(title, body);
  await fs.writeFile(abs, buf);
  return { abs, size: buf.length };
}

async function seedExtraStaffAndCycles(prisma: PrismaClient) {
  const staffSeeds = [
    { firstName: "Dawit", lastName: "Advisor", username: "advisor2", role: UserRole.ADVISOR, pass: "Advisor@1234" },
    { firstName: "Tigist", lastName: "Examiner", username: "examiner2", role: UserRole.EXAMINER_COMMITTEE, pass: "Examiner@1234" },
    { firstName: "Mekdes", lastName: "Proposal", username: "proposal2", role: UserRole.PROPOSAL_COMMITTEE, pass: "Proposal@1234" },
  ] as const;

  for (const s of staffSeeds) {
    const hash = await hashPassword(s.pass);
    const user = await prisma.user.upsert({
      where: { username: s.username },
      update: {},
      create: {
        firstName: s.firstName,
        lastName: s.lastName,
        username: s.username,
        email: `${s.username}@fypms.local`,
        passwordHash: hash,
        role: s.role,
        isActive: true,
        firstLoginSetup: {
          create: { isCompleted: true, mustChangePassword: false, completedAt: new Date() },
        },
      },
    });
    if (s.role === UserRole.ADVISOR) {
      await prisma.advisor.upsert({
        where: { userId: user.id },
        update: {},
        create: { userId: user.id },
      });
    }
  }

  const prevCycle = await prisma.academicCycle.findFirst({
    where: { name: "2025/2026 Academic Year" },
  });
  if (!prevCycle) {
    await prisma.academicCycle.create({
      data: {
        name: "2025/2026 Academic Year",
        startDate: new Date("2025-09-01T00:00:00Z"),
        endDate: new Date("2026-07-31T23:59:59Z"),
      },
    });
  }
}

export async function seedRemainingDemoData(prisma: PrismaClient): Promise<void> {
  await seedExtraStaffAndCycles(prisma);

  const [superadmin, depthead, advisor1, examiner1, examiner2, proposal1, student1, student4, student7, student8, student9] =
    await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { username: "superadmin" } }),
      prisma.user.findUniqueOrThrow({ where: { username: "depthead" } }),
      prisma.user.findUniqueOrThrow({ where: { username: "advisor1" }, include: { advisorProfile: true } }),
      prisma.user.findUniqueOrThrow({ where: { username: "examiner1" } }),
      prisma.user.findUniqueOrThrow({ where: { username: "examiner2" } }),
      prisma.user.findUniqueOrThrow({ where: { username: "proposal1" } }),
      prisma.user.findUniqueOrThrow({ where: { username: "student1" }, include: { studentProfile: true } }),
      prisma.user.findUniqueOrThrow({ where: { username: "student4" }, include: { studentProfile: true } }),
      prisma.user.findUniqueOrThrow({ where: { username: "student7" }, include: { studentProfile: true } }),
      prisma.user.findUniqueOrThrow({ where: { username: "student8" }, include: { studentProfile: true } }),
      prisma.user.findUniqueOrThrow({ where: { username: "student9" }, include: { studentProfile: true } }),
    ]);

  const cycle = await prisma.academicCycle.findFirstOrThrow({
    where: { name: "2026/2027 Academic Year" },
  });
  const groupAlpha = await prisma.projectGroup.findFirstOrThrow({
    where: { name: "Group Alpha (SE-G1)", academicCycleId: cycle.id },
  });
  const groupBeta = await prisma.projectGroup.findFirstOrThrow({
    where: { name: "Group Beta (SE-G2)", academicCycleId: cycle.id },
  });
  const groupGamma = await prisma.projectGroup.findFirstOrThrow({
    where: { name: "Group Gamma (SE-G3)", academicCycleId: cycle.id },
  });

  const gammaApprovedRound = await prisma.titleSubmissionRound.findFirstOrThrow({
    where: { groupId: groupGamma.id, status: TitleRoundStatus.APPROVED_TITLE_SELECTED },
    include: { decision: true },
  });
  const gammaApprovedTitleId = gammaApprovedRound.decision!.selectedTitleId!;

  // 1. AuditLog (>= 2 rows)
  if ((await prisma.auditLog.count()) < 2) {
    await prisma.auditLog.createMany({
      data: [
        {
          actorId: superadmin.id,
          action: AuditAction.USER_CREATED,
          entityType: AuditEntityType.USER,
          entityId: depthead.id,
          metadata: { username: depthead.username, role: depthead.role },
        },
        {
          actorId: examiner1.id,
          action: AuditAction.TITLE_APPROVED,
          entityType: AuditEntityType.TITLE_DECISION,
          entityId: gammaApprovedRound.decision!.id,
          metadata: { groupId: groupGamma.id, selectedTitleId: gammaApprovedTitleId },
        },
      ],
    });
  }

  // 2. Module 4: Proposal, ProposalVersion, ProposalReview (>= 2 rows each)
  if ((await prisma.proposal.count()) === 0) {
    const proposalDir = path.resolve(process.cwd(), "uploads", "proposals");
    await fs.mkdir(proposalDir, { recursive: true });
    await writePdfFile(proposalDir, "demo-gamma-proposal-v1.pdf", "Group Gamma Proposal v1", "Initial FYPMS Proposal Draft");
    await writePdfFile(proposalDir, "demo-gamma-proposal-v2.pdf", "Group Gamma Proposal v2", "Revised FYPMS Proposal Approved");
    await writePdfFile(proposalDir, "demo-beta-proposal-v1.pdf", "Group Beta Proposal v1", "Smart Microgrid Proposal");

    const p1 = await prisma.proposal.create({
      data: {
        groupId: groupGamma.id,
        studentId: student7.id,
        approvedTitleId: gammaApprovedTitleId,
        status: ProposalStatus.APPROVED,
        submittedAt: new Date(Date.now() - 4 * 86_400_000),
        lastReviewedAt: new Date(Date.now() - 3 * 86_400_000),
        approvedAt: new Date(Date.now() - 3 * 86_400_000),
      },
    });
    const pv1 = await prisma.proposalVersion.create({
      data: {
        proposalId: p1.id,
        versionNumber: 1,
        fileUrl: "/uploads/proposals/demo-gamma-proposal-v1.pdf",
        fileName: "gamma-proposal-v1.pdf",
        fileSize: 1024,
        fileMimeType: "application/pdf",
        uploadedById: student7.id,
        status: ProposalStatus.REVISION_REQUESTED,
      },
    });
    const pr1 = await prisma.proposalReview.create({
      data: {
        proposalId: p1.id,
        versionId: pv1.id,
        reviewerId: proposal1.id,
        decision: ProposalDecision.REQUEST_REVISION,
        comments: "Expand system architecture and risk mitigation section.",
        requiredCorrections: "Add database ER overview and testing strategy.",
      },
    });
    const pv2 = await prisma.proposalVersion.create({
      data: {
        proposalId: p1.id,
        versionNumber: 2,
        fileUrl: "/uploads/proposals/demo-gamma-proposal-v2.pdf",
        fileName: "gamma-proposal-v2.pdf",
        fileSize: 1280,
        fileMimeType: "application/pdf",
        uploadedById: student7.id,
        status: ProposalStatus.APPROVED,
      },
    });
    const pr2 = await prisma.proposalReview.create({
      data: {
        proposalId: p1.id,
        versionId: pv2.id,
        reviewerId: proposal1.id,
        decision: ProposalDecision.APPROVE,
        comments: "Revisions addressed cleanly. Proposal approved.",
      },
    });
    await prisma.proposal.update({
      where: { id: p1.id },
      data: { currentVersionId: pv2.id, approvedByReviewId: pr2.id },
    });
    void pr1;

    const p2 = await prisma.proposal.create({
      data: {
        groupId: groupBeta.id,
        studentId: student4.id,
        status: ProposalStatus.PENDING_REVIEW,
        submittedAt: new Date(Date.now() - 86_400_000),
      },
    });
    const p2v1 = await prisma.proposalVersion.create({
      data: {
        proposalId: p2.id,
        versionNumber: 1,
        fileUrl: "/uploads/proposals/demo-beta-proposal-v1.pdf",
        fileName: "beta-proposal-v1.pdf",
        fileSize: 1120,
        fileMimeType: "application/pdf",
        uploadedById: student4.id,
        status: ProposalStatus.PENDING_REVIEW,
      },
    });
    await prisma.proposal.update({
      where: { id: p2.id },
      data: { currentVersionId: p2v1.id },
    });
  }

  // 3. Module 5: ProjectDocument, DocumentVersion, RepositoryReference (>= 2 rows each)
  if ((await prisma.projectDocument.count()) === 0) {
    const wsDir = ensureWorkspaceUploadsDir();
    const srsGammaV1 = await writePdfFile(wsDir, "demo-gamma-srs-v1.pdf", "Group Gamma SRS v1", "Initial Software Requirements Specification");
    const srsGammaV2 = await writePdfFile(wsDir, "demo-gamma-srs-v2.pdf", "Group Gamma SRS v2", "Final Approved Software Requirements Specification");
    const srsAlphaV1 = await writePdfFile(wsDir, "demo-alpha-srs-v1.pdf", "Group Alpha SRS v1", "Draft Software Requirements Specification");

    const docGamma = await prisma.projectDocument.create({
      data: {
        groupId: groupGamma.id,
        type: DocumentType.SRS,
        status: DocumentStatus.APPROVED,
        submittedAt: new Date(Date.now() - 2 * 86_400_000),
      },
    });
    await prisma.documentVersion.create({
      data: {
        documentId: docGamma.id,
        versionNumber: 1,
        fileName: "group-gamma-srs-v1.pdf",
        filePath: toRelativeUploadPath(srsGammaV1.abs),
        mimeType: "application/pdf",
        fileSizeBytes: srsGammaV1.size,
        uploadedById: student7.id,
        note: "Initial SRS upload",
      },
    });
    const docGammaV2 = await prisma.documentVersion.create({
      data: {
        documentId: docGamma.id,
        versionNumber: 2,
        fileName: "group-gamma-srs-v2.pdf",
        filePath: toRelativeUploadPath(srsGammaV2.abs),
        mimeType: "application/pdf",
        fileSizeBytes: srsGammaV2.size,
        uploadedById: student7.id,
        note: "Updated with final acceptance criteria",
      },
    });
    await prisma.projectDocument.update({
      where: { id: docGamma.id },
      data: { currentVersionId: docGammaV2.id },
    });

    const docAlpha = await prisma.projectDocument.create({
      data: {
        groupId: groupAlpha.id,
        type: DocumentType.SRS,
        status: DocumentStatus.SUBMITTED,
        submittedAt: new Date(Date.now() - 86_400_000),
      },
    });
    const docAlphaV1 = await prisma.documentVersion.create({
      data: {
        documentId: docAlpha.id,
        versionNumber: 1,
        fileName: "group-alpha-srs-v1.pdf",
        filePath: toRelativeUploadPath(srsAlphaV1.abs),
        mimeType: "application/pdf",
        fileSizeBytes: srsAlphaV1.size,
        uploadedById: student1.id,
        note: "Draft SRS submission",
      },
    });
    await prisma.projectDocument.update({
      where: { id: docAlpha.id },
      data: { currentVersionId: docAlphaV1.id },
    });
  }

  if ((await prisma.repositoryReference.count()) === 0) {
    await prisma.repositoryReference.createMany({
      data: [
        {
          groupId: groupGamma.id,
          url: "https://github.com/fypms-demo/group-gamma-fypms",
          isValidated: true,
          registeredById: student7.id,
        },
        {
          groupId: groupAlpha.id,
          url: "https://github.com/fypms-demo/group-alpha-platform",
          isValidated: true,
          registeredById: student1.id,
        },
      ],
    });
  }

  // 4. Module 7: WeeklyReport, StudentEvaluation, AdvisorFeedback (>= 2 rows each)
  if ((await prisma.weeklyReport.count()) === 0) {
    const advisorId = advisor1.advisorProfile!.id;
    const alphaMembers = await prisma.groupMember.findMany({
      where: { groupId: groupAlpha.id, leftAt: null },
      include: { student: { include: { user: true } } },
    });

    const wr1 = await prisma.weeklyReport.create({
      data: {
        groupId: groupAlpha.id,
        advisorId,
        academicCycleId: cycle.id,
        reportingWeek: 1,
        periodStart: new Date(Date.now() - 14 * 86_400_000),
        periodEnd: new Date(Date.now() - 7 * 86_400_000),
        accomplishments: "Completed architecture diagram and database schema.",
        incompleteWork: "Task endpoint unit tests still in progress.",
        challenges: "Coordinating group meeting schedule.",
        recommendations: "Finalize test coverage before Week 2 demo.",
        overallAssessment: "Solid initial momentum.",
        overallProgress: WeeklyProgressAssessment.ON_TRACK,
        status: WeeklyReportStatus.REVIEWED,
        submittedAt: new Date(Date.now() - 7 * 86_400_000),
        reviewedAt: new Date(Date.now() - 6 * 86_400_000),
        reviewedById: depthead.id,
        reviewComments: "Good progress; keep tracking test completion.",
      },
    });

    const wr2 = await prisma.weeklyReport.create({
      data: {
        groupId: groupAlpha.id,
        advisorId,
        academicCycleId: cycle.id,
        reportingWeek: 2,
        periodStart: new Date(Date.now() - 7 * 86_400_000),
        periodEnd: new Date(),
        accomplishments: "REST endpoints wired and frontend views scaffolded.",
        incompleteWork: "Demo slides pending.",
        challenges: "Minor integration edge cases on filters.",
        recommendations: "Complete demo slides by Friday.",
        overallAssessment: "On schedule with minor slide delay.",
        overallProgress: WeeklyProgressAssessment.ON_TRACK,
        status: WeeklyReportStatus.SUBMITTED,
        submittedAt: new Date(Date.now() - 3600_000),
      },
    });

    for (const report of [wr1, wr2]) {
      for (const member of alphaMembers) {
        await prisma.studentEvaluation.create({
          data: {
            weeklyReportId: report.id,
            studentId: member.studentId,
            groupId: groupAlpha.id,
            advisorId,
            academicCycleId: cycle.id,
            reportingWeek: report.reportingWeek,
            completedWork: "Delivered assigned API/UI module tasks.",
            incompleteWork: "Minor documentation updates.",
            accomplishments: "Active participation in weekly check-in.",
            challenges: "None critical.",
            rating: 4,
            feedback: "Consistent contribution throughout the reporting week.",
          },
        });
      }
    }

    await prisma.advisorFeedback.createMany({
      data: [
        {
          groupId: groupAlpha.id,
          advisorId,
          studentId: student1.studentProfile!.id,
          weeklyReportId: wr1.id,
          content: "Strong leadership coordinating the group architecture review.",
        },
        {
          groupId: groupAlpha.id,
          advisorId,
          weeklyReportId: wr2.id,
          content: "Ensure all Week 2 task progress logs are updated before defense prep.",
        },
      ],
    });
  }

  // 5. Module 8, 10, 9: Defense, Grades, FinalResults, Appeals (>= 2 rows each)
  if ((await prisma.defenseRecord.count()) === 0) {
    const gammaDefense = await prisma.defenseRecord.create({
      data: {
        groupId: groupGamma.id,
        academicCycleId: cycle.id,
        approvedTitleId: gammaApprovedTitleId,
        examinerId: examiner1.id,
        createdById: depthead.id,
        defenseDate: new Date(Date.now() - 2 * 86_400_000),
        venue: "Engineering Hall 101",
        status: DefenseStatus.COMPLETED,
        notes: "Group Gamma final defense completed successfully.",
        completedAt: new Date(Date.now() - 2 * 86_400_000),
      },
    });

    await prisma.defenseRecord.create({
      data: {
        groupId: groupAlpha.id,
        academicCycleId: cycle.id,
        examinerId: examiner2.id,
        createdById: depthead.id,
        defenseDate: new Date(Date.now() + 7 * 86_400_000),
        venue: "Engineering Seminar Room B",
        status: DefenseStatus.SCHEDULED,
        notes: "Scheduled defense slot for Group Alpha.",
      },
    });

    const gammaMembers = [
      { user: student7, doc: 26, impl: 27, prop: 17, indiv: 16, pub: true },
      { user: student8, doc: 26, impl: 27, prop: 17, indiv: 15, pub: true },
      { user: student9, doc: 26, impl: 27, prop: 17, indiv: 14, pub: false },
    ];

    const createdGrades: {
      gradeId: string;
      studentProfileId: string;
      userId: string;
      indivComponentId: string;
      total: number;
    }[] = [];

    for (const gm of gammaMembers) {
      const grade = await prisma.grade.create({
        data: {
          defenseRecordId: gammaDefense.id,
          academicCycleId: cycle.id,
          groupId: groupGamma.id,
          studentId: gm.user.studentProfile!.id,
          examinerId: examiner1.id,
          status: GradeStatus.SUBMITTED,
          comments: "Strong technical implementation and clear presentation.",
          submittedAt: new Date(Date.now() - 2 * 86_400_000),
          components: {
            create: [
              { component: GradeComponentType.DOCUMENTATION, maxScore: 30, score: gm.doc, evaluatorId: examiner1.id, comments: "Well structured SRS & report" },
              { component: GradeComponentType.IMPLEMENTATION, maxScore: 30, score: gm.impl, evaluatorId: examiner1.id, comments: "Clean full-stack implementation" },
              { component: GradeComponentType.PROPOSAL, maxScore: 20, score: gm.prop, evaluatorId: examiner1.id, comments: "Clear scope alignment" },
              { component: GradeComponentType.INDIVIDUAL, maxScore: 20, score: gm.indiv, evaluatorId: examiner1.id, comments: "Good defense Q&A" },
            ],
          },
        },
        include: { components: true },
      });

      const indivComp = grade.components.find((c) => c.component === GradeComponentType.INDIVIDUAL)!;
      const total = gm.doc + gm.impl + gm.prop + gm.indiv;
      createdGrades.push({
        gradeId: grade.id,
        studentProfileId: gm.user.studentProfile!.id,
        userId: gm.user.id,
        indivComponentId: indivComp.id,
        total,
      });

      const resultStatus = gm.pub ? ResultStatus.PUBLISHED : ResultStatus.FINALIZED;
      const finalResult = await prisma.finalResult.create({
        data: {
          gradeId: grade.id,
          defenseRecordId: gammaDefense.id,
          academicCycleId: cycle.id,
          groupId: groupGamma.id,
          studentProfileId: gm.user.studentProfile!.id,
          studentUserId: gm.user.id,
          sourceGradeVersion: 1,
          documentationMark: gm.doc,
          implementationMark: gm.impl,
          proposalMark: gm.prop,
          individualMark: gm.indiv,
          totalMark: total,
          status: resultStatus,
          finalizedById: examiner1.id,
          finalizedAt: new Date(Date.now() - 86_400_000),
          ...(gm.pub ? { publishedById: depthead.id, publishedAt: new Date(Date.now() - 43_200_000) } : {}),
        },
      });

      await prisma.resultHistory.create({
        data: {
          resultId: finalResult.id,
          action: gm.pub ? ResultHistoryAction.PUBLISHED : ResultHistoryAction.FINALIZED,
          newState: { status: resultStatus, totalMark: total },
          version: 1,
          actorId: gm.pub ? depthead.id : examiner1.id,
          reason: gm.pub ? "Published in initial batch" : "Finalized by Examiner Committee",
        },
      });
    }

    await prisma.defenseHistory.createMany({
      data: [
        {
          defenseRecordId: gammaDefense.id,
          action: DefenseHistoryAction.DEFENSE_CREATED,
          actorId: depthead.id,
          newStatus: DefenseStatus.SCHEDULED,
          reason: "Defense session scheduled",
        },
        {
          defenseRecordId: gammaDefense.id,
          action: DefenseHistoryAction.DEFENSE_COMPLETED,
          actorId: examiner1.id,
          previousStatus: DefenseStatus.SCHEDULED,
          newStatus: DefenseStatus.COMPLETED,
          reason: "Completed final defense",
        },
      ],
    });

    // Appeals (>= 2 rows for Appeal, AppealDecision, ResultRevision)
    const appealDir = ensureAppealUploadsDir();
    const appealFile1 = await writePdfFile(appealDir, "demo-appeal-1.pdf", "Grade Appeal Evidence #1", "Individual contribution evidence log");
    const appealFile2 = await writePdfFile(appealDir, "demo-appeal-2.pdf", "Grade Appeal Evidence #2", "Defense Q&A clarification log");

    const g1 = createdGrades[0]!;
    const g2 = createdGrades[1]!;

    const appeal1 = await prisma.appeal.create({
      data: {
        studentId: g1.studentProfileId,
        gradeId: g1.gradeId,
        componentId: g1.indivComponentId,
        explanation: "Requesting review of Individual component based on backend API ownership.",
        status: AppealStatus.APPROVED,
        supportingDocumentPath: toRelativeUploadPath(appealFile1.abs),
        supportingDocumentName: "appeal-evidence-student7.pdf",
      },
    });
    await prisma.appealDecision.create({
      data: {
        appealId: appeal1.id,
        reviewerId: examiner1.id,
        outcome: "ACCEPTED",
        explanation: "Verified contribution logs; individual score adjusted by +2.",
      },
    });
    await prisma.resultRevision.create({
      data: {
        appealId: appeal1.id,
        gradeId: g1.gradeId,
        componentId: g1.indivComponentId,
        authorizedById: examiner1.id,
        originalScore: 16,
        revisedScore: 18,
        originalComments: "Good defense Q&A",
        revisedComments: "Verified backend ownership during appeal review",
        reason: "Appeal #1 accepted by Examiner Committee",
      },
    });

    const appeal2 = await prisma.appeal.create({
      data: {
        studentId: g2.studentProfileId,
        gradeId: g2.gradeId,
        componentId: g2.indivComponentId,
        explanation: "Requesting re-check of Individual presentation score.",
        status: AppealStatus.APPROVED,
        supportingDocumentPath: toRelativeUploadPath(appealFile2.abs),
        supportingDocumentName: "appeal-evidence-student8.pdf",
      },
    });
    await prisma.appealDecision.create({
      data: {
        appealId: appeal2.id,
        reviewerId: examiner2.id,
        outcome: "ACCEPTED",
        explanation: "Adjusted individual rubric after reviewing demo recording notes.",
      },
    });
    await prisma.resultRevision.create({
      data: {
        appealId: appeal2.id,
        gradeId: g2.gradeId,
        componentId: g2.indivComponentId,
        authorizedById: examiner2.id,
        originalScore: 15,
        revisedScore: 16,
        originalComments: "Good defense Q&A",
        revisedComments: "Updated individual score after appeal",
        reason: "Appeal #2 accepted by Examiner Committee",
      },
    });
  }

  // 6. Module 11: Notifications & Announcements (>= 2 rows each)
  if ((await prisma.notification.count()) === 0) {
    await prisma.notification.createMany({
      data: [
        {
          recipientId: student1.id,
          title: "Title Round 1 Decision Recorded",
          message: "All three titles in Round 1 were rejected with Examiner Committee feedback.",
          type: NotificationType.TITLE_DECISION,
          deliveryStatus: NotificationDeliveryStatus.DELIVERED,
          deliveredAt: new Date(Date.now() - 2 * 86_400_000),
        },
        {
          recipientId: student7.id,
          title: "Project Title Approved",
          message: "Your group's title 'Final Year Project & Defense Management System' was approved.",
          type: NotificationType.TITLE_DECISION,
          deliveryStatus: NotificationDeliveryStatus.DELIVERED,
          deliveredAt: new Date(Date.now() - 4 * 86_400_000),
        },
        {
          recipientId: depthead.id,
          title: "Weekly Report Submitted",
          message: "Advisor Abebe Advisor submitted Week 2 report for Group Alpha (SE-G1).",
          type: NotificationType.WEEKLY_REPORT_SUBMITTED,
          deliveryStatus: NotificationDeliveryStatus.DELIVERED,
          deliveredAt: new Date(Date.now() - 3600_000),
        },
        {
          recipientId: student7.id,
          title: "Final Result Published",
          message: "Your final defense result has been officially published.",
          type: NotificationType.FINAL_GRADE_RELEASED,
          deliveryStatus: NotificationDeliveryStatus.DELIVERED,
          deliveredAt: new Date(Date.now() - 43_200_000),
        },
      ],
    });
  }

  if ((await prisma.announcement.count()) === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          authorId: depthead.id,
          title: "2026/2027 FYP Title & Proposal Deadlines",
          content: "All groups must submit their 3-title rounds and proceed to proposal review on schedule.",
          status: AnnouncementStatus.PUBLISHED,
          targetRoles: [UserRole.STUDENT, UserRole.ADVISOR, UserRole.EXAMINER_COMMITTEE],
          publishedAt: new Date(Date.now() - 5 * 86_400_000),
          expiresAt: new Date(Date.now() + 30 * 86_400_000),
        },
        {
          authorId: depthead.id,
          title: "Final Defense Grading Rubric (30/30/20/20)",
          content: "Examiner Committee members should finalize all defense component scores promptly after defense sessions.",
          status: AnnouncementStatus.PUBLISHED,
          targetRoles: [UserRole.EXAMINER_COMMITTEE, UserRole.STUDENT],
          publishedAt: new Date(Date.now() - 2 * 86_400_000),
          expiresAt: new Date(Date.now() + 30 * 86_400_000),
        },
      ],
    });
  }

  console.log("Seeded demo data across all remaining modules (>= 2 rows per model).");
}
