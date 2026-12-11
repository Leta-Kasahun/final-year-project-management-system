import { randomUUID } from "node:crypto";
import {
  ProjectTitleStatus,
  TitleDecisionType,
  TitleRoundStatus,
  type Prisma,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../../shared/index.js";
import { titleRoundInclude, type TitleRoundRecord } from "./title.selects.js";

export interface DraftSlotWriteInput {
  readonly slotIndex: number;
  readonly title: string;
  readonly normalizedTitle: string;
  readonly description: string;
}

export interface AuditWriteInput {
  readonly actorId: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly metadata?: Prisma.InputJsonValue;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

async function writeAudit(tx: Prisma.TransactionClient, audit: AuditWriteInput) {
  await tx.auditLog.create({
    data: {
      actorId: audit.actorId,
      action: audit.action,
      entityType: audit.entityType,
      entityId: audit.entityId,
      ...(audit.metadata !== undefined ? { metadata: audit.metadata } : {}),
      ipAddress: audit.ipAddress,
      userAgent: audit.userAgent,
    },
  });
}

export const titleMutationRepository = {
  async saveDraftRound(params: {
    groupId: string;
    actorId: string;
    slots: readonly DraftSlotWriteInput[];
    audit: Omit<AuditWriteInput, "entityId">;
  }): Promise<{ round: TitleRoundRecord; removedFilePaths: string[] }> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "ProjectGroup" WHERE "id" = ${params.groupId}::uuid FOR UPDATE
      `;

      const blocking = await tx.titleSubmissionRound.findFirst({
        where: {
          groupId: params.groupId,
          status: {
            in: [
              TitleRoundStatus.APPROVED_TITLE_SELECTED,
              TitleRoundStatus.SUBMITTED,
              TitleRoundStatus.UNDER_REVIEW,
            ],
          },
        },
        select: { status: true },
      });

      if (blocking?.status === TitleRoundStatus.APPROVED_TITLE_SELECTED) {
        throw new ConflictError("This group already has an approved project title");
      }
      if (blocking) {
        throw new ConflictError(
          "Cannot edit or create a draft while a round is pending examination",
        );
      }

      let draft = await tx.titleSubmissionRound.findFirst({
        where: { groupId: params.groupId, status: TitleRoundStatus.DRAFT },
        include: { titles: true },
      });

      if (!draft) {
        const lastRound = await tx.titleSubmissionRound.findFirst({
          where: { groupId: params.groupId },
          orderBy: { roundNumber: "desc" },
          select: { roundNumber: true },
        });
        draft = await tx.titleSubmissionRound.create({
          data: {
            groupId: params.groupId,
            roundNumber: (lastRound?.roundNumber ?? 0) + 1,
            status: TitleRoundStatus.DRAFT,
            createdById: params.actorId,
          },
          include: { titles: true },
        });
      }

      const incomingSlots = new Set(params.slots.map((s) => s.slotIndex));
      const removedFilePaths: string[] = [];
      const toDeleteIds: string[] = [];

      for (const existing of draft.titles) {
        if (!incomingSlots.has(existing.slotIndex)) {
          toDeleteIds.push(existing.id);
          if (existing.filePath) removedFilePaths.push(existing.filePath);
        }
      }
      if (toDeleteIds.length > 0) {
        await tx.projectTitle.deleteMany({ where: { id: { in: toDeleteIds } } });
      }

      const existingBySlot = new Map(draft.titles.map((t) => [t.slotIndex, t]));
      for (const slot of params.slots) {
        const existing = existingBySlot.get(slot.slotIndex);
        if (existing) {
          await tx.projectTitle.update({
            where: { id: existing.id },
            data: { normalizedTitle: `__swap_${slot.slotIndex}_${randomUUID()}` },
          });
        }
      }

      for (const slot of params.slots) {
        const existing = existingBySlot.get(slot.slotIndex);
        if (existing) {
          await tx.projectTitle.update({
            where: { id: existing.id },
            data: {
              title: slot.title,
              normalizedTitle: slot.normalizedTitle,
              description: slot.description,
            },
          });
        } else {
          await tx.projectTitle.create({
            data: {
              roundId: draft.id,
              slotIndex: slot.slotIndex,
              title: slot.title,
              normalizedTitle: slot.normalizedTitle,
              description: slot.description,
            },
          });
        }
      }

      await writeAudit(tx, { ...params.audit, entityId: draft.id });

      const round = await tx.titleSubmissionRound.findUniqueOrThrow({
        where: { id: draft.id },
        include: titleRoundInclude,
      });
      return { round, removedFilePaths };
    });
  },

  async attachPdfToDraftSlot(params: {
    roundId: string;
    groupId: string;
    slotIndex: number;
    fileName: string;
    filePath: string;
    mimeType: string;
    fileSizeBytes: number;
    uploadedById: string;
  }): Promise<{ round: TitleRoundRecord; previousFilePath: string | null }> {
    return prisma.$transaction(async (tx) => {
      const round = await tx.titleSubmissionRound.findUnique({
        where: { id: params.roundId },
        include: { titles: true },
      });
      if (!round || round.groupId !== params.groupId) {
        throw new NotFoundError("Title submission round not found");
      }
      if (round.status !== TitleRoundStatus.DRAFT) {
        throw new ConflictError("Files can only be uploaded while the round is in DRAFT");
      }

      const slot = round.titles.find((t) => t.slotIndex === params.slotIndex);
      if (!slot) {
        throw new BadRequestError(
          `Save title details for slot ${params.slotIndex} before uploading its PDF`,
        );
      }

      const previousFilePath = slot.filePath;
      await tx.projectTitle.update({
        where: { id: slot.id },
        data: {
          fileName: params.fileName,
          filePath: params.filePath,
          mimeType: params.mimeType,
          fileSizeBytes: params.fileSizeBytes,
          uploadedById: params.uploadedById,
        },
      });

      const updated = await tx.titleSubmissionRound.findUniqueOrThrow({
        where: { id: round.id },
        include: titleRoundInclude,
      });
      return { round: updated, previousFilePath };
    });
  },

  async submitDraftRound(params: {
    roundId: string;
    groupId: string;
    actorId: string;
    audit: AuditWriteInput;
  }): Promise<TitleRoundRecord> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "ProjectGroup" WHERE "id" = ${params.groupId}::uuid FOR UPDATE
      `;

      const round = await tx.titleSubmissionRound.findUnique({
        where: { id: params.roundId },
        include: { titles: { orderBy: { slotIndex: "asc" } } },
      });
      if (!round || round.groupId !== params.groupId) {
        throw new NotFoundError("Title submission round not found");
      }
      if (round.status !== TitleRoundStatus.DRAFT) {
        throw new ConflictError("Only DRAFT rounds can be submitted");
      }
      if (round.titles.length !== 3) {
        throw new BadRequestError(
          "A submission round must contain exactly 3 distinct project titles",
        );
      }

      const seenNormalized = new Set<string>();
      for (const slotNum of [1, 2, 3]) {
        const item = round.titles.find((t) => t.slotIndex === slotNum);
        if (!item || item.title.trim().length < 3) {
          throw new BadRequestError(`Title ${slotNum} must be at least 3 characters`);
        }
        if (item.description.trim().length === 0) {
          throw new BadRequestError(`Description for title ${slotNum} is required`);
        }
        if (!item.filePath || !item.fileName) {
          throw new BadRequestError(`PDF attachment for title ${slotNum} is required`);
        }
        if (seenNormalized.has(item.normalizedTitle)) {
          throw new BadRequestError("All 3 titles in a round must be distinct");
        }
        seenNormalized.add(item.normalizedTitle);
      }

      const updated = await tx.titleSubmissionRound.update({
        where: { id: round.id },
        data: {
          status: TitleRoundStatus.SUBMITTED,
          submittedById: params.actorId,
          submittedAt: new Date(),
        },
        include: titleRoundInclude,
      });

      await writeAudit(tx, params.audit);
      return updated;
    });
  },

  async startRoundReview(roundId: string, audit: AuditWriteInput) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "TitleSubmissionRound" WHERE "id" = ${roundId}::uuid FOR UPDATE
      `;
      const round = await tx.titleSubmissionRound.findUnique({
        where: { id: roundId },
      });
      if (!round) throw new NotFoundError("Title submission round not found");
      if (round.status !== TitleRoundStatus.SUBMITTED) {
        throw new ConflictError("Only SUBMITTED rounds can be marked UNDER_REVIEW");
      }

      const updated = await tx.titleSubmissionRound.update({
        where: { id: roundId },
        data: { status: TitleRoundStatus.UNDER_REVIEW },
        include: titleRoundInclude,
      });

      await writeAudit(tx, audit);
      return updated;
    });
  },

  async recordRoundDecision(params: {
    roundId: string;
    decisionType: TitleDecisionType;
    selectedTitleId?: string;
    feedback?: string;
    titleComments: ReadonlyMap<string, string | null>;
    decidedById: string;
    audit: AuditWriteInput;
  }): Promise<TitleRoundRecord> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "TitleSubmissionRound" WHERE "id" = ${params.roundId}::uuid FOR UPDATE
      `;

      const round = await tx.titleSubmissionRound.findUnique({
        where: { id: params.roundId },
        include: { titles: true, decision: true },
      });
      if (!round) throw new NotFoundError("Title submission round not found");
      if (
        round.decision ||
        (round.status !== TitleRoundStatus.SUBMITTED &&
          round.status !== TitleRoundStatus.UNDER_REVIEW)
      ) {
        throw new ConflictError("This title submission round has already been decided");
      }

      const roundTitleIds = new Set(round.titles.map((t) => t.id));
      for (const reviewedId of params.titleComments.keys()) {
        if (!roundTitleIds.has(reviewedId)) {
          throw new BadRequestError(
            "One or more reviewed title IDs do not belong to this submission round",
          );
        }
      }

      if (
        params.decisionType === TitleDecisionType.APPROVED &&
        (!params.selectedTitleId || !roundTitleIds.has(params.selectedTitleId))
      ) {
        throw new BadRequestError("Selected title must belong to this submission round");
      }

      const nextRoundStatus =
        params.decisionType === TitleDecisionType.APPROVED
          ? TitleRoundStatus.APPROVED_TITLE_SELECTED
          : TitleRoundStatus.ALL_REJECTED;

      const decision = await tx.titleDecision.create({
        data: {
          roundId: round.id,
          decisionType: params.decisionType,
          selectedTitleId:
            params.decisionType === TitleDecisionType.APPROVED
              ? (params.selectedTitleId ?? null)
              : null,
          feedback: params.feedback ?? null,
          decidedById: params.decidedById,
        },
      });

      for (const item of round.titles) {
        const nextTitleStatus =
          params.decisionType === TitleDecisionType.APPROVED &&
          item.id === params.selectedTitleId
            ? ProjectTitleStatus.APPROVED
            : ProjectTitleStatus.REJECTED;
        const reviewComment = params.titleComments.get(item.id);
        await tx.projectTitle.update({
          where: { id: item.id },
          data: {
            status: nextTitleStatus,
            ...(reviewComment !== undefined ? { reviewComment } : {}),
          },
        });
      }

      const updatedRound = await tx.titleSubmissionRound.update({
        where: { id: round.id },
        data: { status: nextRoundStatus },
        include: titleRoundInclude,
      });

      await writeAudit(tx, { ...params.audit, entityId: decision.id });
      return updatedRound;
    });
  },
};
