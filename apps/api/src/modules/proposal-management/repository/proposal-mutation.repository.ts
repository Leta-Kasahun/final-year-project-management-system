import type { ProposalDecision, ProposalStatus } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import type {
  SubmitProposalInput,
  SubmitProposalRevisionInput,
  SubmitReviewInput,
  UpdateProposalFileInput,
} from "../types/index.js";
import {
  proposalReviewInclude,
  proposalSummaryInclude,
  proposalVersionInclude,
} from "./proposal.selects.js";

export const proposalMutationRepository = {
  create(input: SubmitProposalInput) {
    return prisma.$transaction(async (tx) => {
      const proposal = await tx.proposal.create({
        data: {
          groupId: input.groupId,
          studentId: input.studentId,
          approvedTitleId: input.approvedTitleId,
          status: input.status,
        },
      });

      const version = await tx.proposalVersion.create({
        data: {
          proposalId: proposal.id,
          versionNumber: 1,
          fileUrl: input.fileUrl,
          fileName: input.fileName,
          fileSize: input.fileSize,
          fileMimeType: input.fileMimeType,
          uploadedById: input.studentId,
          status: input.status,
        },
      });

      return tx.proposal.update({
        where: { id: proposal.id },
        data: { currentVersionId: version.id },
        include: proposalSummaryInclude,
      });
    });
  },

  updateVersionFile(input: UpdateProposalFileInput) {
    return prisma.$transaction(async (tx) => {
      const version = await tx.proposalVersion.update({
        where: { id: input.versionId },
        data: {
          fileUrl: input.fileUrl,
          fileName: input.fileName,
          fileSize: input.fileSize,
          fileMimeType: input.fileMimeType,
          uploadedById: input.uploadedById,
          uploadedAt: new Date(),
        },
        include: proposalVersionInclude,
      });

      const proposal = await tx.proposal.update({
        where: { id: input.proposalId },
        data: { updatedAt: new Date() },
        include: proposalSummaryInclude,
      });

      return { proposal, version };
    });
  },

  submitDraft(proposalId: string, versionId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.proposalVersion.update({
        where: { id: versionId },
        data: { status: "PENDING_REVIEW" },
      });

      return tx.proposal.update({
        where: { id: proposalId },
        data: {
          status: "PENDING_REVIEW",
          submittedAt: new Date(),
        },
        include: proposalSummaryInclude,
      });
    });
  },

  softDelete(proposalId: string) {
    return prisma.proposal.update({
      where: { id: proposalId },
      data: { deletedAt: new Date() },
      select: { id: true, deletedAt: true },
    });
  },

  createVersion(input: SubmitProposalRevisionInput) {
    return prisma.$transaction(async (tx) => {
      const latest = await tx.proposalVersion.findFirst({
        where: { proposalId: input.proposalId },
        orderBy: { versionNumber: "desc" },
        select: { versionNumber: true },
      });

      const nextVersionNumber = (latest?.versionNumber ?? 0) + 1;

      const version = await tx.proposalVersion.create({
        data: {
          proposalId: input.proposalId,
          versionNumber: nextVersionNumber,
          fileUrl: input.fileUrl,
          fileName: input.fileName,
          fileSize: input.fileSize,
          fileMimeType: input.fileMimeType,
          uploadedById: input.uploadedById,
          status: "PENDING_REVIEW",
        },
        include: proposalVersionInclude,
      });

      await tx.proposal.update({
        where: { id: input.proposalId },
        data: {
          currentVersionId: version.id,
          status: "PENDING_REVIEW",
        },
      });

      return version;
    });
  },

  createReview(input: SubmitReviewInput) {
    return prisma.$transaction(async (tx) => {
      const review = await tx.proposalReview.create({
        data: {
          proposalId: input.proposalId,
          versionId: input.versionId,
          reviewerId: input.reviewerId,
          decision: input.decision,
          ...(input.comments !== undefined ? { comments: input.comments } : {}),
          ...(input.requiredCorrections !== undefined
            ? { requiredCorrections: input.requiredCorrections }
            : {}),
        },
        include: proposalReviewInclude,
      });

      let newStatus: ProposalStatus;
      switch (input.decision as ProposalDecision) {
        case "APPROVE":
          newStatus = "APPROVED";
          break;
        case "REJECT":
          newStatus = "REJECTED";
          break;
        case "REQUEST_REVISION":
          newStatus = "REVISION_REQUESTED";
          break;
      }

      await tx.proposal.update({
        where: { id: input.proposalId },
        data: {
          status: newStatus,
          lastReviewedAt: new Date(),
          ...(newStatus === "APPROVED"
            ? { approvedAt: new Date(), approvedByReviewId: review.id }
            : {}),
        },
      });

      await tx.proposalVersion.update({
        where: { id: input.versionId },
        data: { status: newStatus },
      });

      return review;
    });
  },
};
