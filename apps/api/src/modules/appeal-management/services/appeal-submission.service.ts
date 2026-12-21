import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import {
  AppealComponentType,
  AppealDocumentContext,
  AppealHistoryAction,
  AppealStatus,
  NotificationType,
  type Prisma,
  ResultStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { AuditAction, AuditEntityType } from "../../../shared/enums/index.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/exceptions/index.js";
import {
  detectEvidenceFileType,
  resolveSafeUploadPath,
  safeDeleteAbsoluteFile,
  sanitizeEvidenceFilename,
  toRelativeUploadPath,
} from "../../../shared/utils/index.js";
import {
  APPEAL_COMPONENT_MAX_MARK,
  APPEAL_MAX_FILE_SIZE_BYTES,
  APPEAL_MAX_FILES_TOTAL,
} from "../constants/appeal.constants.js";
import { appealRepository, mapAppealDetail } from "../repository/appeal.repository.js";
import type {
  AppealActor,
  EligibleResultDto,
  ResultSnapshotData,
} from "../types/appeal.types.js";
import { sendAppealNotificationOnce } from "./appeal-notification.service.js";
import {
  canUploadEvidenceInStatus,
  computeAppealDeadline,
  evaluateResultEligibility,
  generateAppealReferenceCode,
  getDaysRemaining,
  hasFileCountCapacity,
  isWithinAppealDeadline,
  parseAdvisorCriteriaSnapshot,
  redactAppealForViewer,
} from "./appeal-rules.util.js";

export interface SubmitAppealInput {
  finalResultId: string;
  components: Array<{
    componentType: AppealComponentType;
    explanation: string;
    advisorCriteria?: readonly ("CP1" | "CP2" | "CP3" | "CP4" | "CP5" | "CP6")[] | undefined;
  }>;
  confirmAccuracy: true;
}

async function computeFileSha256(filePath: string): Promise<string> {
  const buf = await fs.readFile(filePath);
  return createHash("sha256").update(buf).digest("hex");
}

function getOriginalComponentMark(
  result: {
    documentationMark: Prisma.Decimal | null;
    implementationMark: Prisma.Decimal | null;
    proposalMark: Prisma.Decimal | null;
    individualMark: Prisma.Decimal | null;
  },
  type: AppealComponentType,
): number | null {
  switch (type) {
    case AppealComponentType.DOCUMENTATION:
      return result.documentationMark !== null ? Number(result.documentationMark) : null;
    case AppealComponentType.IMPLEMENTATION:
      return result.implementationMark !== null ? Number(result.implementationMark) : null;
    case AppealComponentType.PROPOSAL:
      return result.proposalMark !== null ? Number(result.proposalMark) : null;
    case AppealComponentType.ADVISOR_EVALUATION:
      return result.individualMark !== null ? Number(result.individualMark) : null;
  }
}

export const appealSubmissionService = {
  async listEligibleResults(userId: string): Promise<EligibleResultDto[]> {
    const results = await prisma.finalResult.findMany({
      where: {
        studentUserId: userId,
        status: ResultStatus.PUBLISHED,
      },
      orderBy: { publishedAt: "desc" },
      include: {
        academicCycle: { select: { name: true } },
        group: { select: { name: true } },
        defenseRecord: {
          select: { approvedTitle: { select: { title: true } } },
        },
        appeal: { select: { id: true, status: true } },
      },
    });

    const now = new Date();
    return results.map((r) => {
      const check = evaluateResultEligibility({
        status: r.status,
        publishedAt: r.publishedAt,
        hasExistingAppeal: Boolean(r.appeal),
        now,
      });
      const publishedAt = r.publishedAt ?? r.createdAt;
      const deadlineAt = check.deadlineAt ?? computeAppealDeadline(publishedAt);

      return {
        finalResultId: r.id,
        academicCycleName: r.academicCycle.name,
        groupName: r.group.name,
        projectTitle: r.defenseRecord.approvedTitle?.title ?? null,
        documentationMark: r.documentationMark !== null ? Number(r.documentationMark) : null,
        implementationMark: r.implementationMark !== null ? Number(r.implementationMark) : null,
        proposalMark: r.proposalMark !== null ? Number(r.proposalMark) : null,
        individualMark: r.individualMark !== null ? Number(r.individualMark) : null,
        totalMark: r.totalMark !== null ? Number(r.totalMark) : null,
        advisorEvaluationBreakdown: parseAdvisorCriteriaSnapshot(r.advisorEvaluationSnapshot),
        publishedAt: publishedAt.toISOString(),
        deadlineAt: deadlineAt.toISOString(),
        isWithinDeadline: isWithinAppealDeadline(publishedAt, now),
        daysRemaining: getDaysRemaining(deadlineAt, now),
        hasExistingAppeal: Boolean(r.appeal),
        existingAppealId: r.appeal?.id ?? null,
        existingAppealStatus: r.appeal?.status ?? null,
        eligible: check.eligible,
        ineligibilityReason: check.reason,
      };
    });
  },

  async submitAppeal(actor: AppealActor, input: SubmitAppealInput) {
    const student = await prisma.student.findUnique({
      where: { userId: actor.userId },
      select: { id: true },
    });
    if (!student) {
      throw new ForbiddenError("No student profile found for your account.");
    }

    const now = new Date();

    const createdId = await prisma.$transaction(async (tx) => {
      const result = await tx.finalResult.findFirst({
        where: {
          id: input.finalResultId,
          studentUserId: actor.userId,
        },
      });
      if (!result) {
        throw new NotFoundError("Published result not found for your account.");
      }

      const existing = await tx.appeal.findUnique({
        where: { finalResultId: result.id },
        select: { id: true },
      });

      const eligibility = evaluateResultEligibility({
        status: result.status,
        publishedAt: result.publishedAt,
        hasExistingAppeal: Boolean(existing),
        now,
      });

      if (!eligibility.eligible || !result.publishedAt || !eligibility.deadlineAt) {
        throw new ConflictError(
          eligibility.reason ?? "This result is not eligible for appeal.",
        );
      }

      const advisorSnapshot = parseAdvisorCriteriaSnapshot(
        result.advisorEvaluationSnapshot,
      );
      const originalSnapshot: ResultSnapshotData = {
        finalResultId: result.id,
        documentationMark:
          result.documentationMark !== null ? Number(result.documentationMark) : null,
        implementationMark:
          result.implementationMark !== null ? Number(result.implementationMark) : null,
        proposalMark:
          result.proposalMark !== null ? Number(result.proposalMark) : null,
        individualMark:
          result.individualMark !== null ? Number(result.individualMark) : null,
        totalMark: result.totalMark !== null ? Number(result.totalMark) : null,
        resultVersion: result.resultVersion,
        publishedAt: result.publishedAt.toISOString(),
        advisorEvaluationSnapshot: advisorSnapshot,
      };

      const referenceCode = generateAppealReferenceCode(now);

      const appeal = await tx.appeal.create({
        data: {
          referenceCode,
          studentId: student.id,
          studentUserId: actor.userId,
          groupId: result.groupId,
          academicCycleId: result.academicCycleId,
          finalResultId: result.id,
          resultPublishedAt: result.publishedAt,
          deadlineAt: eligibility.deadlineAt,
          originalResultSnapshot: originalSnapshot as unknown as Prisma.InputJsonObject,
          status: AppealStatus.SUBMITTED,
          studentConfirmedAccuracy: true,
          components: {
            create: input.components.map((comp) => ({
              componentType: comp.componentType,
              maxMark: APPEAL_COMPONENT_MAX_MARK[comp.componentType],
              originalMark: getOriginalComponentMark(result, comp.componentType),
              explanation: comp.explanation.trim(),
              advisorCriteria:
                comp.componentType === AppealComponentType.ADVISOR_EVALUATION &&
                comp.advisorCriteria
                  ? [...comp.advisorCriteria]
                  : [],
              ...(comp.componentType === AppealComponentType.ADVISOR_EVALUATION &&
              advisorSnapshot
                ? {
                    originalCriteriaSnapshot:
                      advisorSnapshot as unknown as Prisma.InputJsonObject,
                  }
                : {}),
            })),
          },
        },
      });

      await tx.appealHistory.create({
        data: {
          appealId: appeal.id,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.SUBMITTED,
          fromStatus: null,
          toStatus: AppealStatus.SUBMITTED,
          newState: {
            referenceCode,
            challengedComponents: input.components.map((c) => c.componentType),
          },
          isInternal: false,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_SUBMITTED,
          entityType: AuditEntityType.APPEAL,
          entityId: appeal.id,
          metadata: {
            referenceCode,
            finalResultId: result.id,
            challengedComponents: input.components.map((c) => c.componentType),
          },
        },
      });

      return appeal.id;
    }).catch((err: unknown) => {
      if ((err as { code?: string }).code === "P2002") {
        throw new ConflictError(
          "A formal appeal has already been submitted for this published result.",
        );
      }
      throw err;
    });

    await sendAppealNotificationOnce({
      appealId: createdId,
      recipientId: actor.userId,
      eventKey: "submitted",
      type: NotificationType.APPEAL_SUBMITTED,
      title: "Result appeal submitted",
      message:
        "Your formal result appeal has been submitted and queued for Department Head screening.",
      href: "/dashboard/student/appeals",
    });

    const detail = await appealRepository.findDetailById(createdId);
    if (!detail) throw new NotFoundError("Appeal not found after creation.");
    return redactAppealForViewer(mapAppealDetail(detail), UserRole.STUDENT);
  },

  async uploadDocuments(
    actor: AppealActor,
    appealId: string,
    files: Express.Multer.File[],
  ) {
    if (!files.length) {
      throw new BadRequestError("Please attach at least one supporting document.");
    }

    const cleanup = async () => {
      await Promise.all(files.map((f) => safeDeleteAbsoluteFile(f.path)));
    };

    try {
      const appeal = await prisma.appeal.findUnique({
        where: { id: appealId },
        select: {
          id: true,
          studentUserId: true,
          status: true,
          _count: { select: { documents: true } },
          infoRequests: {
            where: { respondedAt: null },
            orderBy: { requestedAt: "desc" },
            take: 1,
            select: { id: true },
          },
        },
      });

      if (!appeal) throw new NotFoundError("Appeal not found.");
      if (appeal.studentUserId !== actor.userId) {
        throw new ForbiddenError("You can only upload documents to your own appeal.");
      }
      if (!canUploadEvidenceInStatus(appeal.status)) {
        throw new ConflictError(
          "Additional documents can only be uploaded during initial submission or when the Department Head requests additional information.",
        );
      }
      if (!hasFileCountCapacity(appeal._count.documents, files.length)) {
        throw new BadRequestError(
          `Maximum ${APPEAL_MAX_FILES_TOTAL} supporting files allowed across the entire appeal. You already have ${appeal._count.documents}.`,
        );
      }

      const validated: Array<{
        originalName: string;
        storedPath: string;
        mimeType: string;
        sizeBytes: number;
        sha256: string;
      }> = [];

      for (const file of files) {
        if (file.size > APPEAL_MAX_FILE_SIZE_BYTES) {
          throw new BadRequestError(
            `File "${file.originalname}" exceeds the 3 MB maximum size.`,
          );
        }
        const detected = await detectEvidenceFileType(file.path);
        if (!detected) {
          throw new BadRequestError(
            `File "${file.originalname}" is not a valid PDF, JPG, JPEG, or PNG file.`,
          );
        }
        const sha256 = await computeFileSha256(file.path);
        validated.push({
          originalName: sanitizeEvidenceFilename(
            file.originalname,
            detected.extension,
          ),
          storedPath: toRelativeUploadPath(file.path),
          mimeType: detected.mimeType,
          sizeBytes: file.size,
          sha256,
        });
      }

      const isAdditional =
        appeal.status === AppealStatus.RETURNED_FOR_INFORMATION;
      const openInfoRequestId = isAdditional
        ? appeal.infoRequests[0]?.id ?? null
        : null;

      await prisma.$transaction(async (tx) => {
        const currentCount = await tx.appealDocument.count({
          where: { appealId: appeal.id },
        });
        if (!hasFileCountCapacity(currentCount, validated.length)) {
          throw new BadRequestError(
            `Maximum ${APPEAL_MAX_FILES_TOTAL} supporting files allowed across the entire appeal.`,
          );
        }

        await tx.appealDocument.createMany({
          data: validated.map((v) => ({
            appealId: appeal.id,
            uploadedById: actor.userId,
            context: isAdditional
              ? AppealDocumentContext.ADDITIONAL_INFORMATION
              : AppealDocumentContext.INITIAL_SUBMISSION,
            infoRequestId: openInfoRequestId,
            originalName: v.originalName,
            storedPath: v.storedPath,
            mimeType: v.mimeType,
            sizeBytes: v.sizeBytes,
            sha256: v.sha256,
          })),
        });
      });

      const detail = await appealRepository.findDetailById(appeal.id);
      if (!detail) throw new NotFoundError("Appeal not found.");
      return redactAppealForViewer(mapAppealDetail(detail), UserRole.STUDENT);
    } catch (error) {
      await cleanup();
      throw error;
    }
  },

  async submitInfoResponse(
    actor: AppealActor,
    appealId: string,
    responseText: string,
  ) {
    await prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.findUnique({
        where: { id: appealId },
        include: {
          infoRequests: {
            where: { respondedAt: null },
            orderBy: { requestedAt: "desc" },
            take: 1,
          },
        },
      });
      if (!appeal) throw new NotFoundError("Appeal not found.");
      if (appeal.studentUserId !== actor.userId) {
        throw new ForbiddenError("You can only respond to your own appeal.");
      }
      if (appeal.status !== AppealStatus.RETURNED_FOR_INFORMATION) {
        throw new ConflictError(
          "This appeal is not currently awaiting additional information.",
        );
      }

      const openRequest = appeal.infoRequests[0];
      if (!openRequest) {
        throw new ConflictError("No open information request found.");
      }

      await tx.appealInfoRequest.update({
        where: { id: openRequest.id },
        data: {
          studentResponse: responseText.trim(),
          respondedAt: new Date(),
        },
      });

      const nextStatus = appeal.assignedCommitteeUserId
        ? AppealStatus.UNDER_REVIEW
        : AppealStatus.SUBMITTED;

      await tx.appeal.update({
        where: { id: appeal.id },
        data: { status: nextStatus },
      });

      await tx.appealHistory.create({
        data: {
          appealId: appeal.id,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.INFO_SUBMITTED,
          fromStatus: AppealStatus.RETURNED_FOR_INFORMATION,
          toStatus: nextStatus,
          reason: responseText.trim(),
          isInternal: false,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_INFO_SUBMITTED,
          entityType: AuditEntityType.APPEAL,
          entityId: appeal.id,
          metadata: { infoRequestId: openRequest.id, nextStatus },
        },
      });
    });

    const detail = await appealRepository.findDetailById(appealId);
    if (!detail) throw new NotFoundError("Appeal not found.");
    return redactAppealForViewer(mapAppealDetail(detail), UserRole.STUDENT);
  },

  async resolveAuthorizedDocument(
    actor: AppealActor,
    appealId: string,
    documentId: string,
  ) {
    const doc = await prisma.appealDocument.findFirst({
      where: { id: documentId, appealId },
      include: {
        appeal: {
          include: {
            group: {
              select: {
                advisorAssignments: {
                  where: { endedAt: null },
                  select: { advisor: { select: { userId: true } } },
                },
              },
            },
            components: { select: { componentType: true } },
          },
        },
      },
    });

    if (!doc) throw new NotFoundError("Supporting document not found.");

    const isStudentOwner =
      actor.role === UserRole.STUDENT &&
      doc.appeal.studentUserId === actor.userId;
    const isDeptHead = actor.role === UserRole.DEPARTMENT_HEAD;
    const isAssignedCommittee =
      actor.role === UserRole.EXAMINER_COMMITTEE &&
      doc.appeal.assignedCommitteeUserId === actor.userId;
    const isIndependentReviewer =
      doc.appeal.independentReviewerUserId === actor.userId;
    const isGroupAdvisorForDispute =
      actor.role === UserRole.ADVISOR &&
      doc.appeal.components.some(
        (c) => c.componentType === AppealComponentType.ADVISOR_EVALUATION,
      ) &&
      Boolean(
        doc.appeal.group?.advisorAssignments.some(
          (a) => a.advisor.userId === actor.userId,
        ),
      );

    if (
      !isStudentOwner &&
      !isDeptHead &&
      !isAssignedCommittee &&
      !isIndependentReviewer &&
      !isGroupAdvisorForDispute
    ) {
      throw new ForbiddenError(
        "You are not authorized to access this confidential document.",
      );
    }

    const absolutePath = resolveSafeUploadPath(doc.storedPath);
    return {
      absolutePath,
      mimeType: doc.mimeType,
      originalName: doc.originalName,
    };
  },
};
