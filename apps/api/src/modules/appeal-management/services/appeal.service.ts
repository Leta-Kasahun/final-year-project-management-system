import { promises as fs } from "node:fs";
import { AppealStatus, NotificationType } from "../../../generated/prisma/client.js";
import { notificationService } from "../../notification-management/index.js";
import { prisma } from "../../../lib/prisma.js";
import {
  appealRepository,
  type CreateAppealInput,
  type CreateResultRevisionInput,
} from "../repository/appeal.repository.js";
import {
  hasPdfSignature,
  safeDeleteAbsoluteFile,
  toRelativeUploadPath,
} from "../../../shared/utils/index.js";

export const appealService = {
  async submitAppeal(
    userId: string,
    input: Omit<CreateAppealInput, "studentId">
  ) {
    const student = await prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!student) throw new Error("Student record not found for this user.");

    return appealRepository.create({
      ...input,
      studentId: student.id,
    });
  },

  async listMyAppeals(userId: string, page: number, limit: number) {
    const student = await prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!student) throw new Error("Student record not found for this user.");

    return appealRepository.listByStudent(student.id, page, limit);
  },

  async uploadSupportingDocument(
    userId: string,
    appealId: string,
    file: Express.Multer.File
  ) {
    const student = await prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!student) {
      await safeDeleteAbsoluteFile(file.path);
      throw new Error("Student record not found for this user.");
    }

    try {
      const validPdf = await hasPdfSignature(file.path);
      if (!validPdf) throw new Error("The uploaded file is not a valid PDF.");

      const relativePath = toRelativeUploadPath(file.path);

      return await appealRepository.attachDocument(
        appealId,
        student.id,
        relativePath,
        file.originalname
      );
    } catch (error) {
      await safeDeleteAbsoluteFile(file.path);
      throw error;
    }
  },

  async recordDecision(
    reviewerId: string,
    appealId: string,
    outcome: string,
    explanation: string,
  ) {
    const appeal = await prisma.appeal.findUnique({
      where: { id: appealId },
      select: { student: { select: { userId: true } } },
    });

    if (!appeal) throw new Error("Appeal not found.");

    const decision = await appealRepository.recordDecision(
      appealId,
      reviewerId,
      outcome,
      explanation,
    );

    await notificationService.createNotification({
      recipientId: appeal.student.userId,
      title: "Appeal decision recorded",
      message: `Your appeal decision is: ${outcome}. ${explanation}`,
      type: NotificationType.APPEAL_DECISION,
    }).catch((error: unknown) => {
      console.error("Appeal decision notification failed:", error);
    });

    return decision;
  },

  async updateStatus(appealId: string, status: AppealStatus) {
    return appealRepository.updateStatus(appealId, status);
  },

  async reviseResult(input: CreateResultRevisionInput) {
    if (!input.reason.trim()) {
      throw new Error("A reason is required for result revision.");
    }

    return appealRepository.reviseResult(input);
  },
};

