import type { ProposalDecision, ProposalStatus } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import type {
  ListProposalsQuery,
  SubmitProposalInput,
  SubmitProposalRevisionInput,
  SubmitReviewInput,
} from "../types/index.js";

export const proposalRepository = {
  async findMany(query: ListProposalsQuery) {
    const { page, limit, status, studentId, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    const where = {
      ...(status ? { status } : {}),
      ...(studentId ? { studentId } : {}),
    };

    const orderByField = sortBy as "submittedAt" | "lastReviewedAt" | "approvedAt";

    const [items, total] = await Promise.all([
      prisma.proposal.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [orderByField]: sortOrder },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              username: true,
              studentId: true,
            },
          },
          currentVersion: {
            include: {
              uploadedBy: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  username: true,
                },
              },
            },
          },
        },
      }),
      prisma.proposal.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.proposal.findUnique({
      where: { id },
      include: {
        student: true,
        versions: {
          orderBy: { versionNumber: "asc" },
          include: {
            uploadedBy: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
              },
            },
          },
        },
        reviews: {
          orderBy: { reviewedAt: "desc" },
          include: {
            reviewer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
              },
            },
            version: {
              select: {
                id: true,
                versionNumber: true,
              },
            },
          },
        },
        currentVersion: {
          include: {
            uploadedBy: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
              },
            },
          },
        },
      },
    });
  },

  async findByStudentId(studentId: string) {
    return prisma.proposal.findFirst({
      where: { studentId },
      include: {
        student: true,
        currentVersion: true,
        versions: {
          orderBy: { versionNumber: "desc" },
        },
        reviews: {
          orderBy: { reviewedAt: "desc" },
          include: {
            reviewer: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
              },
            },
          },
        },
      },
    });
  },

  async create(input: SubmitProposalInput) {
    return prisma.$transaction(async (tx) => {
      const proposalData: {
        studentId: string;
        approvedTitleId?: string;
        status: "PENDING_REVIEW";
      } = {
        studentId: input.studentId,
        status: "PENDING_REVIEW",
      };

      if (input.approvedTitleId) {
        proposalData.approvedTitleId = input.approvedTitleId;
      }

      const proposal = await tx.proposal.create({
        data: proposalData,
        include: {
          student: true,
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
          status: "PENDING_REVIEW",
        },
      });

      const updatedProposal = await tx.proposal.update({
        where: { id: proposal.id },
        data: { currentVersionId: version.id },
        include: {
          student: true,
          currentVersion: {
            include: {
              uploadedBy: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  username: true,
                },
              },
            },
          },
        },
      });

      return updatedProposal;
    });
  },

  async createVersion(input: SubmitProposalRevisionInput) {
    return prisma.$transaction(async (tx) => {
      const proposal = await tx.proposal.findUnique({
        where: { id: input.proposalId },
        include: { versions: true },
      });

      if (!proposal) {
        return null;
      }

      const nextVersionNumber = proposal.versions.length + 1;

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
        include: {
          uploadedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              username: true,
            },
          },
        },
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

  async createReview(input: SubmitReviewInput) {
    return prisma.$transaction(async (tx) => {
      const reviewData: {
        proposalId: string;
        versionId: string;
        reviewerId: string;
        decision: ProposalDecision;
        comments?: string;
        requiredCorrections?: string;
      } = {
        proposalId: input.proposalId,
        versionId: input.versionId,
        reviewerId: input.reviewerId,
        decision: input.decision,
      };

      if (input.comments) {
        reviewData.comments = input.comments;
      }

      if (input.requiredCorrections) {
        reviewData.requiredCorrections = input.requiredCorrections;
      }

      const review = await tx.proposalReview.create({
        data: reviewData,
        include: {
          reviewer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              username: true,
            },
          },
          version: {
            select: {
              id: true,
              versionNumber: true,
            },
          },
        },
      });

      let newStatus: ProposalStatus;
      let approvedByReviewId: string | null = null;

      switch (input.decision as ProposalDecision) {
        case "APPROVE":
          newStatus = "APPROVED";
          approvedByReviewId = review.id;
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
            ? { approvedAt: new Date(), approvedByReviewId }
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

  async getVersions(proposalId: string) {
    return prisma.proposalVersion.findMany({
      where: { proposalId },
      orderBy: { versionNumber: "asc" },
      include: {
        uploadedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
          },
        },
      },
    });
  },

  async getReviews(proposalId: string) {
    return prisma.proposalReview.findMany({
      where: { proposalId },
      orderBy: { reviewedAt: "desc" },
      include: {
        reviewer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
          },
        },
        version: {
          select: {
            id: true,
            versionNumber: true,
          },
        },
      },
    });
  },
};
