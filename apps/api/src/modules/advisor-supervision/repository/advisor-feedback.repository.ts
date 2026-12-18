import {
  AdvisorFeedbackType,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import {
  AuditAction,
  AuditEntityType,
} from "../../../shared/index.js";
import type { SupervisionActorContext } from "../types/index.js";
import { writeSupervisionAudit } from "./audit.writer.js";
import { supervisionFeedbackSelect } from "./supervision.selects.js";

interface CreateFeedbackInput {
  readonly groupId: string;
  readonly advisorId: string;
  readonly studentId: string | null;
  readonly weeklyReportId: string | null;
  readonly content: string;
  readonly type: AdvisorFeedbackType;
}

export const advisorFeedbackRepository = {
  create(input: CreateFeedbackInput, ctx: SupervisionActorContext) {
    return prisma.$transaction(async (tx) => {
      const feedback = await tx.advisorFeedback.create({
        data: {
          groupId: input.groupId,
          advisorId: input.advisorId,
          ...(input.studentId ? { studentId: input.studentId } : {}),
          ...(input.weeklyReportId
            ? { weeklyReportId: input.weeklyReportId }
            : {}),
          content: input.content,
          type: input.type,
        },
        select: { id: true },
      });

      await writeSupervisionAudit(tx, {
        actorId: ctx.actorId,
        action: AuditAction.ADVISOR_FEEDBACK_CREATED,
        entityType: AuditEntityType.ADVISOR_FEEDBACK,
        entityId: feedback.id,
        metadata: {
          groupId: input.groupId,
          advisorId: input.advisorId,
          studentId: input.studentId,
          weeklyReportId: input.weeklyReportId,
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      return tx.advisorFeedback.findUniqueOrThrow({
        where: { id: feedback.id },
        select: supervisionFeedbackSelect,
      });
    });
  },
};
