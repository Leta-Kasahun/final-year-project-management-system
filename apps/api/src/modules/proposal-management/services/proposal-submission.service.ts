import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  NotFoundError,
  emitDomainEvent,
  safeDeleteAbsoluteFile,
  safeDeleteStoredFile,
} from "../../../shared/index.js";
import { prisma } from "../../../lib/prisma.js";
import {
  proposalMutationRepository,
  proposalQueryRepository,
} from "../repository/index.js";
import type {
  ProposalDto,
  ProposalPrerequisiteDto,
  ProposalRequestContext,
  ProposalSubmitMode,
  ProposalVersionDto,
} from "../types/index.js";
import {
  assertProposalLeaderMutation,
  isInitialUnreviewedProposal,
  requireLeaderGroupWithApprovedTitle,
  validateUploadedPdfOrCleanup,
} from "./proposal-access.helper.js";
import { toProposalDto, toProposalVersionDto } from "./proposal.mapper.js";

export const proposalSubmissionService = {
  async getMyPrerequisites(
    ctx: ProposalRequestContext,
  ): Promise<ProposalPrerequisiteDto> {
    const active = await proposalQueryRepository.findActiveStudentGroup(ctx.actorId);
    if (!active) {
      return {
        hasActiveGroup: false,
        isLeader: false,
        group: null,
        approvedTitle: null,
        existingProposalId: null,
        canSubmit: false,
        reason:
          "You must be assigned to an active project group before submitting a proposal.",
      };
    }

    const memberIds = active.group.members.map((m) => m.student.userId);
    const [approvedRound, existingProposal] = await Promise.all([
      proposalQueryRepository.findApprovedTitleForGroup(active.group.id),
      proposalQueryRepository.findProposalForGroup(active.group.id, memberIds),
    ]);

    const selected = approvedRound?.decision?.selectedTitle ?? null;
    const approvedTitle =
      approvedRound && selected
        ? {
            id: selected.id,
            title: selected.title,
            description: selected.description,
            roundId: approvedRound.id,
            roundNumber: approvedRound.roundNumber,
            decidedAt: approvedRound.decision?.decidedAt ?? null,
          }
        : null;

    let reason: string | null = null;
    if (!approvedTitle) {
      reason =
        "Your group does not have an approved project title yet. Complete title examination first.";
    } else if (!active.isLeader) {
      reason =
        "Only the designated group leader can submit or revise the proposal.";
    } else if (existingProposal) {
      reason = "Your group already has an active proposal submission.";
    }

    return {
      hasActiveGroup: true,
      isLeader: active.isLeader,
      group: {
        id: active.group.id,
        name: active.group.name,
        academicCycleName: active.group.academicCycle.name,
      },
      approvedTitle,
      existingProposalId: existingProposal?.id ?? null,
      canSubmit: active.isLeader && Boolean(approvedTitle) && !existingProposal,
      reason,
    };
  },

  async submitProposal(
    approvedTitleIdInput: string | undefined,
    submitMode: ProposalSubmitMode,
    file: Express.Multer.File | undefined,
    ctx: ProposalRequestContext,
  ): Promise<ProposalDto> {
    try {
      const uploaded = await validateUploadedPdfOrCleanup(file);
      const { group, approvedTitle, memberUserIds } =
        await requireLeaderGroupWithApprovedTitle(ctx.actorId);

      if (approvedTitleIdInput && approvedTitleIdInput !== approvedTitle.id) {
        throw new BadRequestError(
          "Selected title does not match your group's approved project title",
        );
      }

      const existing = await proposalQueryRepository.findProposalForGroup(
        group.id,
        memberUserIds,
      );
      if (existing) {
        throw new BadRequestError("Your group already has an active proposal");
      }

      const targetStatus = submitMode === "DRAFT" ? "DRAFT" : "PENDING_REVIEW";
      const proposal = await proposalMutationRepository.create({
        groupId: group.id,
        studentId: ctx.actorId,
        approvedTitleId: approvedTitle.id,
        status: targetStatus,
        ...uploaded,
      });

      await prisma.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action:
            targetStatus === "DRAFT"
              ? AuditAction.PROPOSAL_DRAFT_SAVED
              : AuditAction.PROPOSAL_SUBMITTED,
          entityType: AuditEntityType.PROPOSAL,
          entityId: proposal.id,
          metadata: {
            groupId: group.id,
            approvedTitleId: approvedTitle.id,
            fileName: uploaded.fileName,
            status: targetStatus,
          },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      if (targetStatus === "PENDING_REVIEW") {
        emitDomainEvent("proposal:submitted", {
          proposalId: proposal.id,
          groupId: group.id,
          isRevision: false,
        });
      }

      return toProposalDto(proposal, {
        groupMap: new Map([
          [
            group.id,
            {
              id: group.id,
              name: group.name,
              academicCycleName: group.academicCycle.name,
            },
          ],
        ]),
        titleMap: new Map([
          [approvedTitle.id, { id: approvedTitle.id, title: approvedTitle.title }],
        ]),
      });
    } catch (error) {
      await safeDeleteAbsoluteFile(file?.path);
      throw error;
    }
  },

  async updateProposalFile(
    proposalId: string,
    file: Express.Multer.File | undefined,
    ctx: ProposalRequestContext,
  ): Promise<ProposalDto> {
    try {
      const uploaded = await validateUploadedPdfOrCleanup(file);
      const proposal = await proposalQueryRepository.findById(proposalId);
      if (!proposal) {
        throw new NotFoundError("Proposal not found");
      }

      await assertProposalLeaderMutation(proposal, ctx);

      if (!isInitialUnreviewedProposal(proposal) || !proposal.currentVersion) {
        throw new BadRequestError(
          "File can only be replaced while in draft or before the first review begins",
        );
      }

      const oldFileUrl = proposal.currentVersion.fileUrl;
      const oldFileName = proposal.currentVersion.fileName;

      const { proposal: updated } =
        await proposalMutationRepository.updateVersionFile({
          proposalId,
          versionId: proposal.currentVersion.id,
          ...uploaded,
          uploadedById: ctx.actorId,
        });

      await safeDeleteStoredFile(oldFileUrl);

      await prisma.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action: AuditAction.PROPOSAL_FILE_UPDATED,
          entityType: AuditEntityType.PROPOSAL,
          entityId: proposalId,
          metadata: {
            versionId: proposal.currentVersion.id,
            oldFileName,
            newFileName: uploaded.fileName,
          },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      if (proposal.groupId) {
      emitDomainEvent("proposal:submitted", {
        proposalId,
        groupId: proposal.groupId,
        isRevision: false,
      });
    }

    const contextMaps = await proposalQueryRepository.findContextMaps([updated]);
      return toProposalDto(updated, contextMaps);
    } catch (error) {
      await safeDeleteAbsoluteFile(file?.path);
      throw error;
    }
  },

  async submitDraft(
    proposalId: string,
    ctx: ProposalRequestContext,
  ): Promise<ProposalDto> {
    const proposal = await proposalQueryRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    await assertProposalLeaderMutation(proposal, ctx);

    if (proposal.status !== "DRAFT" || !proposal.currentVersionId) {
      throw new BadRequestError("Only draft proposals with a PDF can be submitted");
    }

    const updated = await proposalMutationRepository.submitDraft(
      proposalId,
      proposal.currentVersionId,
    );

    await prisma.auditLog.create({
      data: {
        actorId: ctx.actorId,
        action: AuditAction.PROPOSAL_SUBMITTED,
        entityType: AuditEntityType.PROPOSAL,
        entityId: proposalId,
        metadata: {
          groupId: proposal.groupId,
          approvedTitleId: proposal.approvedTitleId,
          versionId: proposal.currentVersionId,
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    if (proposal.groupId) {
      emitDomainEvent("proposal:submitted", {
        proposalId,
        groupId: proposal.groupId,
        isRevision: false,
      });
    }

    const contextMaps = await proposalQueryRepository.findContextMaps([updated]);
    return toProposalDto(updated, contextMaps);
  },

  async softDeleteProposal(
    proposalId: string,
    ctx: ProposalRequestContext,
  ): Promise<{ id: string; deletedAt: Date | null }> {
    const proposal = await proposalQueryRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    await assertProposalLeaderMutation(proposal, ctx);

    if (!isInitialUnreviewedProposal(proposal)) {
      throw new BadRequestError(
        "Only drafted or unreviewed initial proposals can be deleted",
      );
    }

    const deleted = await proposalMutationRepository.softDelete(proposalId);

    await prisma.auditLog.create({
      data: {
        actorId: ctx.actorId,
        action: AuditAction.PROPOSAL_DELETED,
        entityType: AuditEntityType.PROPOSAL,
        entityId: proposalId,
        metadata: {
          previousStatus: proposal.status,
          groupId: proposal.groupId,
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    return deleted;
  },

  async submitRevision(
    proposalId: string,
    file: Express.Multer.File | undefined,
    ctx: ProposalRequestContext,
  ): Promise<ProposalVersionDto> {
    try {
      const uploaded = await validateUploadedPdfOrCleanup(file);
      const proposal = await proposalQueryRepository.findById(proposalId);
      if (!proposal) {
        throw new NotFoundError("Proposal not found");
      }

      await assertProposalLeaderMutation(proposal, ctx);

      if (proposal.status !== "REVISION_REQUESTED") {
        throw new BadRequestError(
          "Revision uploads are only allowed when revision is requested",
        );
      }

      const version = await proposalMutationRepository.createVersion({
        proposalId,
        ...uploaded,
        uploadedById: ctx.actorId,
      });

      await prisma.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action: AuditAction.PROPOSAL_VERSION_UPLOADED,
          entityType: AuditEntityType.PROPOSAL_VERSION,
          entityId: version.id,
          metadata: { proposalId, versionNumber: version.versionNumber },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      if (proposal.groupId) {
        emitDomainEvent("proposal:submitted", {
          proposalId,
          groupId: proposal.groupId,
          isRevision: true,
        });
      }

      return toProposalVersionDto(version);
    } catch (error) {
      await safeDeleteAbsoluteFile(file?.path);
      throw error;
    }
  },
};
