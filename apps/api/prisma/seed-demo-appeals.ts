import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  AppealAdvisorCriterion,
  AppealComponentDecisionType,
  AppealComponentType,
  AppealCorrectionStatus,
  AppealDocumentContext,
  AppealHistoryAction,
  AppealOverallRecommendation,
  AppealStatus,
  ResultHistoryAction,
  ResultStatus,
  UserRole,
  type Prisma,
  type PrismaClient,
} from "../src/generated/prisma/client.js";
import {
  ensureAppealUploadsDir,
  toRelativeUploadPath,
} from "../src/shared/utils/file.util.js";

function buildMinimalPdfBuffer(title: string, body: string): Buffer {
  const safeTitle = title.replace(/[()\\]/g, "");
  const safeBody = body.replace(/[()\\]/g, "");
  const content = `BT /F1 12 Tf 50 750 Td (${safeTitle}) Tj 0 -20 Td (${safeBody}) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${content.length} >> stream
${content}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
trailer << /Root 1 0 R >>
%%EOF`;
  return Buffer.from(pdf, "ascii");
}

async function ensureDemoEvidenceFile(
  filename: string,
  title: string,
  body: string,
) {
  const dir = ensureAppealUploadsDir();
  const abs = path.join(dir, filename);
  const buffer = buildMinimalPdfBuffer(title, body);
  await fs.writeFile(abs, buffer);
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  return {
    storedPath: toRelativeUploadPath(abs),
    sizeBytes: buffer.length,
    sha256,
  };
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export async function seedDemoAppeals(prisma: PrismaClient): Promise<void> {
  const deptHead = await prisma.user.findFirst({
    where: { role: UserRole.DEPARTMENT_HEAD, isActive: true },
    select: { id: true, role: true },
  });
  const examiner = await prisma.user.findFirst({
    where: { role: UserRole.EXAMINER_COMMITTEE, isActive: true },
    select: { id: true, role: true },
  });
  const advisor = await prisma.user.findFirst({
    where: { role: UserRole.ADVISOR, isActive: true },
    select: { id: true, role: true },
  });

  if (!deptHead || !examiner) {
    console.log("Skipping demo appeals seed: missing Department Head or Examiner Committee user.");
    return;
  }

  const publishedResults = await prisma.finalResult.findMany({
    where: {
      status: ResultStatus.PUBLISHED,
      publishedAt: { not: null },
      appeal: null,
    },
    orderBy: { publishedAt: "desc" },
    take: 6,
  });

  if (publishedResults.length === 0) {
    console.log("Skipping demo appeals seed: no unappealed published FinalResult records found.");
    return;
  }

  // Keep the first published result unappealed so a student can test fresh submission
  const [eligibleForSubmission, rSubmitted, rInfo, rUnderReview, rPartial, rClosed] =
    publishedResults;

  if (eligibleForSubmission) {
    // Refresh publication date so the 7-day submission window is open for demo testing
    await prisma.finalResult.update({
      where: { id: eligibleForSubmission.id },
      data: { publishedAt: new Date(Date.now() - 86_400_000) },
    });
  }

  const doc1 = await ensureDemoEvidenceFile(
    "appeal-demo-documentation-evidence.pdf",
    "Appeal Supporting Evidence - Documentation",
    "Appendix B rubric mapping and revised table of contents evidence.",
  );
  const doc2 = await ensureDemoEvidenceFile(
    "appeal-demo-advisor-logs.pdf",
    "Appeal Supporting Evidence - Advisor Evaluation",
    "Weekly supervision attendance and Git commit log summary for CP2 and CP4.",
  );

  // 1. SUBMITTED appeal (multi-component: Documentation + Advisor Evaluation CP2/CP4)
  if (rSubmitted && !(await prisma.appeal.findUnique({ where: { referenceCode: "APP-2026-900001" } }))) {
    const pubAt = rSubmitted.publishedAt ?? new Date(Date.now() - 2 * 86_400_000);
    const snapshot = {
      finalResultId: rSubmitted.id,
      documentationMark: Number(rSubmitted.documentationMark ?? 22),
      implementationMark: Number(rSubmitted.implementationMark ?? 24),
      proposalMark: Number(rSubmitted.proposalMark ?? 16),
      individualMark: Number(rSubmitted.individualMark ?? 15),
      totalMark: Number(rSubmitted.totalMark ?? 77),
      resultVersion: rSubmitted.resultVersion,
      publishedAt: pubAt.toISOString(),
      advisorEvaluationSnapshot: null,
    };

    const appeal = await prisma.appeal.create({
      data: {
        referenceCode: "APP-2026-900001",
        studentId: rSubmitted.studentProfileId,
        studentUserId: rSubmitted.studentUserId,
        groupId: rSubmitted.groupId,
        academicCycleId: rSubmitted.academicCycleId,
        finalResultId: rSubmitted.id,
        resultPublishedAt: pubAt,
        deadlineAt: addDays(pubAt, 7),
        originalResultSnapshot: snapshot as unknown as Prisma.InputJsonObject,
        status: AppealStatus.SUBMITTED,
        studentConfirmedAccuracy: true,
        components: {
          create: [
            {
              componentType: AppealComponentType.DOCUMENTATION,
              maxMark: 30,
              originalMark: rSubmitted.documentationMark ?? 22,
              explanation:
                "Appendix B test matrix and system deployment guide were submitted on time but appear excluded from the rubric score.",
            },
            {
              componentType: AppealComponentType.ADVISOR_EVALUATION,
              maxMark: 20,
              originalMark: rSubmitted.individualMark ?? 15,
              advisorCriteria: [AppealAdvisorCriterion.CP2, AppealAdvisorCriterion.CP4],
              explanation:
                "Weekly supervision logs and repository commits demonstrate full participation in CP2 and CP4 milestones.",
            },
          ],
        },
        documents: {
          create: [
            {
              uploadedById: rSubmitted.studentUserId,
              context: AppealDocumentContext.INITIAL_SUBMISSION,
              originalName: "documentation-appendix-evidence.pdf",
              storedPath: doc1.storedPath,
              mimeType: "application/pdf",
              sizeBytes: doc1.sizeBytes,
              sha256: doc1.sha256,
            },
          ],
        },
        history: {
          create: [
            {
              actorId: rSubmitted.studentUserId,
              actorRole: UserRole.STUDENT,
              action: AppealHistoryAction.SUBMITTED,
              toStatus: AppealStatus.SUBMITTED,
              isInternal: false,
            },
          ],
        },
      },
    });
    await prisma.appealNotificationLog.create({
      data: {
        appealId: appeal.id,
        recipientId: rSubmitted.studentUserId,
        eventKey: "submitted",
      },
    });
  }

  // 2. RETURNED_FOR_INFORMATION appeal
  if (rInfo && !(await prisma.appeal.findUnique({ where: { referenceCode: "APP-2026-900002" } }))) {
    const pubAt = rInfo.publishedAt ?? new Date(Date.now() - 3 * 86_400_000);
    await prisma.appeal.create({
      data: {
        referenceCode: "APP-2026-900002",
        studentId: rInfo.studentProfileId,
        studentUserId: rInfo.studentUserId,
        groupId: rInfo.groupId,
        academicCycleId: rInfo.academicCycleId,
        finalResultId: rInfo.id,
        resultPublishedAt: pubAt,
        deadlineAt: addDays(pubAt, 7),
        status: AppealStatus.RETURNED_FOR_INFORMATION,
        studentConfirmedAccuracy: true,
        components: {
          create: [
            {
              componentType: AppealComponentType.IMPLEMENTATION,
              maxMark: 30,
              originalMark: rInfo.implementationMark ?? 20,
              explanation:
                "The live demo included the role-based notification module which was marked incomplete in the final sheet.",
            },
          ],
        },
        infoRequests: {
          create: [
            {
              requestedById: deptHead.id,
              message:
                "Please attach the signed defense demonstration checklist or repository commit reference confirming the module was completed before the defense date.",
            },
          ],
        },
        history: {
          create: [
            {
              actorId: rInfo.studentUserId,
              actorRole: UserRole.STUDENT,
              action: AppealHistoryAction.SUBMITTED,
              toStatus: AppealStatus.SUBMITTED,
              isInternal: false,
            },
            {
              actorId: deptHead.id,
              actorRole: UserRole.DEPARTMENT_HEAD,
              action: AppealHistoryAction.INFO_REQUESTED,
              fromStatus: AppealStatus.SUBMITTED,
              toStatus: AppealStatus.RETURNED_FOR_INFORMATION,
              reason: "Requested supporting commit proof for implementation claim.",
              isInternal: false,
            },
          ],
        },
      },
    });
  }

  // 3. UNDER_REVIEW appeal (assigned to Examiner Committee with review v1 & advisor clarification)
  if (rUnderReview && !(await prisma.appeal.findUnique({ where: { referenceCode: "APP-2026-900003" } }))) {
    const pubAt = rUnderReview.publishedAt ?? new Date(Date.now() - 4 * 86_400_000);
    const appeal = await prisma.appeal.create({
      data: {
        referenceCode: "APP-2026-900003",
        studentId: rUnderReview.studentProfileId,
        studentUserId: rUnderReview.studentUserId,
        groupId: rUnderReview.groupId,
        academicCycleId: rUnderReview.academicCycleId,
        finalResultId: rUnderReview.id,
        resultPublishedAt: pubAt,
        deadlineAt: addDays(pubAt, 7),
        status: AppealStatus.UNDER_REVIEW,
        studentConfirmedAccuracy: true,
        assignedCommitteeUserId: examiner.id,
        assignedById: deptHead.id,
        assignedAt: new Date(Date.now() - 86_400_000),
        departmentHeadInternalNotes:
          "Committee should cross-check weekly report #4 before recommending CP3 adjustment.",
        components: {
          create: [
            {
              componentType: AppealComponentType.ADVISOR_EVALUATION,
              maxMark: 20,
              originalMark: rUnderReview.individualMark ?? 14,
              advisorCriteria: [AppealAdvisorCriterion.CP3],
              explanation:
                "CP3 rubric score does not reflect completed backend integration work reviewed in Week 4.",
              advisorClarification: advisor
                ? "Student completed the API layer on time; minor delay occurred on unit test coverage."
                : null,
              advisorClarificationById: advisor?.id ?? null,
              advisorClarificationAt: advisor ? new Date(Date.now() - 43_200_000) : null,
            },
          ],
        },
        documents: {
          create: [
            {
              uploadedById: rUnderReview.studentUserId,
              context: AppealDocumentContext.INITIAL_SUBMISSION,
              originalName: "advisor-supervision-logs.pdf",
              storedPath: doc2.storedPath,
              mimeType: "application/pdf",
              sizeBytes: doc2.sizeBytes,
              sha256: doc2.sha256,
            },
          ],
        },
        history: {
          create: [
            {
              actorId: rUnderReview.studentUserId,
              actorRole: UserRole.STUDENT,
              action: AppealHistoryAction.SUBMITTED,
              toStatus: AppealStatus.SUBMITTED,
              isInternal: false,
            },
            {
              actorId: deptHead.id,
              actorRole: UserRole.DEPARTMENT_HEAD,
              action: AppealHistoryAction.COMMITTEE_ASSIGNED,
              fromStatus: AppealStatus.SUBMITTED,
              toStatus: AppealStatus.UNDER_REVIEW,
              isInternal: false,
            },
          ],
        },
      },
      include: { components: true },
    });

    const comp = appeal.components[0];
    if (comp) {
      await prisma.appealReview.create({
        data: {
          appealId: appeal.id,
          reviewerId: examiner.id,
          versionNumber: 1,
          overallRecommendation: AppealOverallRecommendation.APPROVE,
          overallSummary:
            "Verified commit history and advisor clarification; recommend +1 mark adjustment on CP3.",
          studentVisibleSummary:
            "Initial committee review completed and forwarded to Department Head.",
          components: {
            create: [
              {
                appealComponentId: comp.id,
                finding: "Evidence confirms API delivery ahead of defense milestone.",
                recommendation: AppealComponentDecisionType.ACCEPTED,
                recommendedMark: Math.min(20, Number(comp.originalMark ?? 14) + 1),
                internalNotes: "Cross-checked against Week 4 supervision report.",
              },
            ],
          },
        },
      });
    }
  }

  // 4. PARTIALLY_APPROVED appeal (with Module 10 ResultHistory APPEAL_REVISED record)
  if (rPartial && !(await prisma.appeal.findUnique({ where: { referenceCode: "APP-2026-900004" } }))) {
    const pubAt = rPartial.publishedAt ?? new Date(Date.now() - 5 * 86_400_000);
    const oldDoc = Number(rPartial.documentationMark ?? 21);
    const newDoc = Math.min(30, oldDoc + 2);
    const nextVersion = rPartial.resultVersion + 1;

    const historyEntry = await prisma.resultHistory.create({
      data: {
        resultId: rPartial.id,
        resultVersion: nextVersion,
        action: ResultHistoryAction.APPEAL_REVISED,
        actorId: deptHead.id,
        reason: "Approved Documentation component appeal (APP-2026-900004).",
        previousState: {
          documentationMark: oldDoc,
          implementationMark: Number(rPartial.implementationMark ?? 0),
          proposalMark: Number(rPartial.proposalMark ?? 0),
          individualMark: Number(rPartial.individualMark ?? 0),
          totalMark: Number(rPartial.totalMark ?? 0),
          status: rPartial.status,
          version: rPartial.version,
        },
        newState: {
          documentationMark: newDoc,
          implementationMark: Number(rPartial.implementationMark ?? 0),
          proposalMark: Number(rPartial.proposalMark ?? 0),
          individualMark: Number(rPartial.individualMark ?? 0),
          totalMark: Number(rPartial.totalMark ?? 0) + (newDoc - oldDoc),
          status: rPartial.status,
          version: rPartial.version + 1,
        },
        version: rPartial.version + 1,
      },
    });

    await prisma.appeal.create({
      data: {
        referenceCode: "APP-2026-900004",
        studentId: rPartial.studentProfileId,
        studentUserId: rPartial.studentUserId,
        groupId: rPartial.groupId,
        academicCycleId: rPartial.academicCycleId,
        finalResultId: rPartial.id,
        resultPublishedAt: pubAt,
        deadlineAt: addDays(pubAt, 7),
        status: AppealStatus.PARTIALLY_APPROVED,
        studentConfirmedAccuracy: true,
        assignedCommitteeUserId: examiner.id,
        assignedById: deptHead.id,
        assignedAt: new Date(Date.now() - 3 * 86_400_000),
        decidedById: deptHead.id,
        decidedAt: new Date(Date.now() - 86_400_000),
        finalDecisionExplanation:
          "Documentation rubric score adjusted by +2 based on verified appendix evidence. Proposal claim was not supported.",
        correctionStatus: AppealCorrectionStatus.COMPLETED,
        correctionReferenceId: historyEntry.id,
        correctionResultVersion: nextVersion,
        correctionCompletedAt: new Date(Date.now() - 80_000_000),
        components: {
          create: [
            {
              componentType: AppealComponentType.DOCUMENTATION,
              maxMark: 30,
              originalMark: oldDoc,
              explanation: "Appendix B testing evidence was omitted from initial documentation mark.",
              decision: AppealComponentDecisionType.ACCEPTED,
              decisionReason: "Verified missing appendix B documentation against grading rubric.",
              revisedMark: newDoc,
              decidedById: deptHead.id,
              decidedAt: new Date(Date.now() - 86_400_000),
            },
            {
              componentType: AppealComponentType.PROPOSAL,
              maxMark: 20,
              originalMark: rPartial.proposalMark ?? 15,
              explanation: "Requesting reconsideration of proposal literature review score.",
              decision: AppealComponentDecisionType.REJECTED,
              decisionReason: "Original proposal rubric assessment remains accurately justified.",
              decidedById: deptHead.id,
              decidedAt: new Date(Date.now() - 86_400_000),
            },
          ],
        },
        history: {
          create: [
            {
              actorId: rPartial.studentUserId,
              actorRole: UserRole.STUDENT,
              action: AppealHistoryAction.SUBMITTED,
              toStatus: AppealStatus.SUBMITTED,
              isInternal: false,
            },
            {
              actorId: deptHead.id,
              actorRole: UserRole.DEPARTMENT_HEAD,
              action: AppealHistoryAction.FINAL_DECISION_RECORDED,
              fromStatus: AppealStatus.UNDER_REVIEW,
              toStatus: AppealStatus.PARTIALLY_APPROVED,
              reason: "Documentation accepted (+2); Proposal rejected.",
              isInternal: false,
            },
            {
              actorId: deptHead.id,
              actorRole: UserRole.DEPARTMENT_HEAD,
              action: AppealHistoryAction.CORRECTION_COMPLETED,
              newState: { historyEntryId: historyEntry.id, resultVersion: nextVersion },
              isInternal: false,
            },
          ],
        },
      },
    });
  }

  // 5. CLOSED appeal (ready to test Department Head reopening with mandatory reason)
  if (rClosed && !(await prisma.appeal.findUnique({ where: { referenceCode: "APP-2026-900005" } }))) {
    const pubAt = rClosed.publishedAt ?? new Date(Date.now() - 6 * 86_400_000);
    await prisma.appeal.create({
      data: {
        referenceCode: "APP-2026-900005",
        studentId: rClosed.studentProfileId,
        studentUserId: rClosed.studentUserId,
        groupId: rClosed.groupId,
        academicCycleId: rClosed.academicCycleId,
        finalResultId: rClosed.id,
        resultPublishedAt: pubAt,
        deadlineAt: addDays(pubAt, 7),
        status: AppealStatus.CLOSED,
        studentConfirmedAccuracy: true,
        decidedById: deptHead.id,
        decidedAt: new Date(Date.now() - 2 * 86_400_000),
        finalDecisionExplanation: "Insufficient supporting evidence to revise the published proposal mark.",
        correctionStatus: AppealCorrectionStatus.NOT_REQUIRED,
        closedById: deptHead.id,
        closedAt: new Date(Date.now() - 86_400_000),
        closureReason: "Manually closed after final rejection decision was communicated.",
        components: {
          create: [
            {
              componentType: AppealComponentType.PROPOSAL,
              maxMark: 20,
              originalMark: rClosed.proposalMark ?? 16,
              explanation: "Requesting review of proposal methodology rubric scoring.",
              decision: AppealComponentDecisionType.REJECTED,
              decisionReason: "Methodology rubric deduction aligns with committee minutes.",
              decidedById: deptHead.id,
              decidedAt: new Date(Date.now() - 2 * 86_400_000),
            },
          ],
        },
        history: {
          create: [
            {
              actorId: rClosed.studentUserId,
              actorRole: UserRole.STUDENT,
              action: AppealHistoryAction.SUBMITTED,
              toStatus: AppealStatus.SUBMITTED,
              isInternal: false,
            },
            {
              actorId: deptHead.id,
              actorRole: UserRole.DEPARTMENT_HEAD,
              action: AppealHistoryAction.CLOSED,
              fromStatus: AppealStatus.REJECTED,
              toStatus: AppealStatus.CLOSED,
              reason: "Manually closed after final rejection decision was communicated.",
              isInternal: false,
            },
          ],
        },
      },
    });
  }

  console.log("Seeded demo Student Result Appeal records (idempotent).");
}
