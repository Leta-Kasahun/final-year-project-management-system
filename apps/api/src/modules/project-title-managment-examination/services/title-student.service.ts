import {
  ProjectTitleStatus,
  TitleRoundStatus,
} from "../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  emitDomainEvent,
  hasPdfSignature,
  safeDeleteAbsoluteFile,
  safeDeleteStoredFile,
  sanitizeDownloadFilename,
  toRelativeUploadPath,
} from "../../../shared/index.js";
import {
  titleMutationRepository,
  titleQueryRepository,
} from "../repository/index.js";
import { normalizeTitleText, type SaveTitleDraftInput } from "../schemas/index.js";
import type { MyGroupTitlesDto, TitleRequestContext } from "../types/index.js";
import { toTitleRoundDto } from "./title.mapper.js";

async function requireLeaderGroup(userId: string, groupId?: string) {
  const group = await titleQueryRepository.findActiveStudentGroup(userId, groupId);
  if (!group) {
    throw new NotFoundError("No active project group found for your account");
  }
  const membership = group.members.find((m) => m.student.userId === userId);
  if (!membership?.isLeader) {
    throw new ForbiddenError(
      "Only the designated group leader can manage or submit project titles",
    );
  }
  return group;
}

export const titleStudentService = {
  async getMyGroupTitles(
    ctx: TitleRequestContext,
    groupId?: string,
  ): Promise<MyGroupTitlesDto> {
    const group = await titleQueryRepository.findActiveStudentGroup(
      ctx.actorId,
      groupId,
    );

    if (!group) {
      return {
        group: null,
        isLeader: false,
        canManageDraft: false,
        approvedTitle: null,
        activeRound: null,
        rounds: [],
      };
    }

    const roundRecords = await titleQueryRepository.findRoundsByGroup(group.id);
    const rounds = roundRecords.map(toTitleRoundDto);
    const membership = group.members.find((m) => m.student.userId === ctx.actorId);
    const isLeader = Boolean(membership?.isLeader);

    const approvedRound = rounds.find(
      (r) => r.status === TitleRoundStatus.APPROVED_TITLE_SELECTED,
    );
    const approvedTitle =
      approvedRound?.titles.find((t) => t.status === ProjectTitleStatus.APPROVED) ??
      null;

    const activeRound =
      rounds.find(
        (r) =>
          r.status === TitleRoundStatus.DRAFT ||
          r.status === TitleRoundStatus.SUBMITTED ||
          r.status === TitleRoundStatus.UNDER_REVIEW,
      ) ?? null;

    const hasPendingReview =
      activeRound?.status === TitleRoundStatus.SUBMITTED ||
      activeRound?.status === TitleRoundStatus.UNDER_REVIEW;

    return {
      group: {
        id: group.id,
        name: group.name,
        isActive: group.isActive,
        academicCycle: group.academicCycle,
      },
      isLeader,
      canManageDraft: isLeader && !approvedTitle && !hasPendingReview,
      approvedTitle,
      activeRound,
      rounds,
    };
  },

  async saveDraft(input: SaveTitleDraftInput, ctx: TitleRequestContext) {
    const group = await requireLeaderGroup(ctx.actorId, input.groupId);

    const slots = input.titles.map((item) => ({
      slotIndex: item.slotIndex,
      title: item.title.trim(),
      normalizedTitle: normalizeTitleText(item.title),
      description: item.description.trim(),
    }));

    const { round, removedFilePaths } = await titleMutationRepository.saveDraftRound(
      {
        groupId: group.id,
        actorId: ctx.actorId,
        slots,
        audit: {
          actorId: ctx.actorId,
          action: AuditAction.TITLE_DRAFT_SAVED,
          entityType: AuditEntityType.TITLE_SUBMISSION_ROUND,
          metadata: { groupId: group.id, slotCount: slots.length },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      },
    );

    await Promise.all(removedFilePaths.map((filePath) => safeDeleteStoredFile(filePath)));
    return toTitleRoundDto(round);
  },

  async uploadSlotPdf(
    roundId: string,
    slotIndex: number,
    file: Express.Multer.File | undefined,
    ctx: TitleRequestContext,
  ) {
    if (!file) {
      throw new BadRequestError("A PDF file is required");
    }

    try {
      const group = await requireLeaderGroup(ctx.actorId);
      const isPdf = await hasPdfSignature(file.path);
      if (!isPdf) {
        throw new BadRequestError("Uploaded file is not a valid PDF document");
      }

      const relativePath = toRelativeUploadPath(file.path);
      const safeName = sanitizeDownloadFilename(file.originalname);

      const { round, previousFilePath } =
        await titleMutationRepository.attachPdfToDraftSlot({
          roundId,
          groupId: group.id,
          slotIndex,
          fileName: safeName,
          filePath: relativePath,
          mimeType: "application/pdf",
          fileSizeBytes: file.size,
          uploadedById: ctx.actorId,
        });

      if (previousFilePath && previousFilePath !== relativePath) {
        await safeDeleteStoredFile(previousFilePath);
      }

      return toTitleRoundDto(round);
    } catch (error) {
      await safeDeleteAbsoluteFile(file.path);
      throw error;
    }
  },

  async submitRound(roundId: string, ctx: TitleRequestContext) {
    const group = await requireLeaderGroup(ctx.actorId);
    const updated = await titleMutationRepository.submitDraftRound({
      roundId,
      groupId: group.id,
      actorId: ctx.actorId,
      audit: {
        actorId: ctx.actorId,
        action: AuditAction.TITLE_ROUND_SUBMITTED,
        entityType: AuditEntityType.TITLE_SUBMISSION_ROUND,
        entityId: roundId,
        metadata: { groupId: group.id },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });
    const dto = toTitleRoundDto(updated);
    emitDomainEvent("title:round-submitted", {
      groupId: group.id,
      roundId: dto.id,
      roundNumber: dto.roundNumber,
    });
    return dto;
  },
};
