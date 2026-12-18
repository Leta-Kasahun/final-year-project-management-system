import { prisma } from "../../../lib/prisma.js";
import {
  AppealStatus,
  GradeStatus,
} from "../../../generated/prisma/client.js";

export interface CreateAppealInput {
  studentId: string;
  gradeId: string;
  componentId?: string;
  explanation: string;
}

export interface CreateResultRevisionInput {
  appealId: string;
  authorizedById: string;
  revisedScore: number;
  revisedComments?: string;
  reason: string;
}

export const appealRepository = {
  async create(input: CreateAppealInput) {
    const grade = await prisma.grade.findFirst({
      where: {
        id: input.gradeId,
        studentId: input.studentId,
        status: GradeStatus.SUBMITTED,
      },
      select: {
        id: true,
        defenseRecord: { select: { status: true } },
      },
    });

    if (!grade) throw new Error("Submitted grade not found for this student.");
    if (grade.defenseRecord.status !== "COMPLETED") {
      throw new Error("The defense must be completed before an appeal.");
    }

    if (input.componentId) {
      const component = await prisma.gradeComponent.findFirst({
        where: { id: input.componentId, gradeId: input.gradeId },
        select: { id: true },
      });
      if (!component) {
        throw new Error("The selected component does not belong to this grade.");
      }
    }

    return prisma.appeal.create({
      data: {
        studentId: input.studentId,
        gradeId: input.gradeId,
        componentId: input.componentId ?? null,
        explanation: input.explanation,
      },
    });
  },

  async listByStudent(studentId: string, page: number, limit: number) {
    const [appeals, total] = await Promise.all([
      prisma.appeal.findMany({
        where: { studentId },
        orderBy: { submittedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          decisions: { orderBy: { createdAt: "desc" } },
          revisions: { orderBy: { createdAt: "desc" } },
        },
      }),
      prisma.appeal.count({ where: { studentId } }),
    ]);

    return {
      appeals,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async attachDocument(
    appealId: string,
    studentId: string,
    documentPath: string,
    documentName: string,
  ) {
    const result = await prisma.appeal.updateMany({
      where: {
        id: appealId,
        studentId,
        status: AppealStatus.SUBMITTED,
        supportingDocumentPath: null,
      },
      data: {
        supportingDocumentPath: documentPath,
        supportingDocumentName: documentName,
      },
    });

    if (result.count === 0) {
      throw new Error("Appeal not found, already has a document, or is no longer accepting documents.");
    }

    return prisma.appeal.findUniqueOrThrow({ where: { id: appealId } });
  },

  async recordDecision(
    appealId: string,
    reviewerId: string,
    outcome: string,
    explanation: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.appeal.updateMany({
        where: { id: appealId, status: AppealStatus.UNDER_REVIEW },
        data: { status: AppealStatus.DECIDED },
      });

      if (updated.count === 0) {
        const appeal = await tx.appeal.findUnique({
          where: { id: appealId },
          select: { id: true },
        });
        if (!appeal) throw new Error("Appeal not found.");
        throw new Error("Only appeals under review can receive a decision.");
      }

      return tx.appealDecision.create({
        data: { appealId, reviewerId, outcome, explanation },
      });
    });
  },

  async updateStatus(appealId: string, status: AppealStatus) {
    if (status !== AppealStatus.UNDER_REVIEW) {
      throw new Error("The only permitted manual status change is to UNDER_REVIEW.");
    }

    const updated = await prisma.appeal.updateMany({
      where: { id: appealId, status: AppealStatus.SUBMITTED },
      data: { status: AppealStatus.UNDER_REVIEW },
    });

    if (updated.count === 0) {
      const appeal = await prisma.appeal.findUnique({
        where: { id: appealId },
        select: { id: true },
      });
      if (!appeal) throw new Error("Appeal not found.");
      throw new Error("Only submitted appeals can be moved to under review.");
    }

    return prisma.appeal.findUniqueOrThrow({ where: { id: appealId } });
  },

  async reviseResult(input: CreateResultRevisionInput) {
    return prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.findUnique({
        where: { id: input.appealId },
        include: { decisions: true },
      });

      if (!appeal) throw new Error("Appeal not found.");
      if (appeal.status !== AppealStatus.DECIDED) {
        throw new Error("Only decided appeals can revise a result.");
      }

      const approved = appeal.decisions.some(
        (decision) => decision.outcome.trim().toUpperCase() === "APPROVED",
      );

      if (!approved) {
        throw new Error("The appeal must be approved before revising a result.");
      }

      if (!appeal.componentId) {
        throw new Error("This appeal is not linked to a specific grade component.");
      }

      const component = await tx.gradeComponent.findFirst({
        where: { id: appeal.componentId, gradeId: appeal.gradeId },
      });

      if (!component) throw new Error("Grade component not found.");

      if (
        !Number.isFinite(input.revisedScore) ||
        input.revisedScore < 0 ||
        input.revisedScore > Number(component.maxScore)
      ) {
        throw new Error("Revised score must be between zero and the component maximum.");
      }

      const revision = await tx.resultRevision.create({
        data: {
          appealId: appeal.id,
          gradeId: appeal.gradeId,
          componentId: component.id,
          authorizedById: input.authorizedById,
          originalScore: component.score,
          revisedScore: input.revisedScore,
          originalComments: component.comments,
          revisedComments: input.revisedComments ?? null,
          reason: input.reason,
        },
      });

      await tx.gradeComponent.update({
        where: { id: component.id },
        data: {
          score: input.revisedScore,
          comments: input.revisedComments ?? component.comments,
        },
      });

      return revision;
    });
  },
};
