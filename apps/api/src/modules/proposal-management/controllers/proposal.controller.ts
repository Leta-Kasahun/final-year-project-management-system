import type { Request, Response } from "express";
import { asyncHandler, BadRequestError } from "../../../shared/index.js";
import { proposalService } from "../services/index.js";
import type {
  ListProposalsQuery,
  ProposalRequestContext,
} from "../types/index.js";

export const proposalController = {
  submitProposal: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new BadRequestError("Proposal document is required");
    }

    const actorId = req.user?.id;
    const actorRole = req.user?.role;

    if (!actorId || !actorRole) {
      throw new BadRequestError("Authentication required");
    }

    const fileUrl = `/uploads/proposals/${req.file.filename || Date.now()}_${req.file.originalname}`;

    const ctx: ProposalRequestContext = {
      actorId,
      actorRole,
      ipAddress: req.ip || null,
      userAgent: req.get("user-agent") || null,
    };

    const proposal = await proposalService.submitProposal(
      {
        studentId: actorId,
        approvedTitleId: req.body.approvedTitleId,
        fileUrl,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        fileMimeType: req.file.mimetype,
      },
      ctx
    );

    res.status(201).json({
      success: true,
      data: proposal,
      message: "Proposal submitted successfully",
    });
  }),

  listProposals: asyncHandler(async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    const actorRole = req.user?.role;

    if (!actorId || !actorRole) {
      throw new BadRequestError("Authentication required");
    }

    const ctx: ProposalRequestContext = {
      actorId,
      actorRole,
      ipAddress: req.ip || null,
      userAgent: req.get("user-agent") || null,
    };

    const baseQuery = {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      sortBy: (req.query.sortBy as ListProposalsQuery["sortBy"]) || "submittedAt",
      sortOrder: (req.query.sortOrder as ListProposalsQuery["sortOrder"]) || "desc",
    };

    const query: ListProposalsQuery = req.query.status || req.query.studentId
      ? {
          ...baseQuery,
          ...(req.query.status ? { status: req.query.status as ListProposalsQuery["status"] } : {}),
          ...(req.query.studentId ? { studentId: req.query.studentId as string } : {}),
        }
      : baseQuery;

    const result = await proposalService.listProposals(query, ctx);

    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getProposalById: asyncHandler(async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    const actorRole = req.user?.role;

    if (!actorId || !actorRole) {
      throw new BadRequestError("Authentication required");
    }

    const proposalId = req.params.id;
    if (!proposalId || typeof proposalId !== "string") {
      throw new BadRequestError("Invalid proposal ID");
    }

    const ctx: ProposalRequestContext = {
      actorId,
      actorRole,
      ipAddress: req.ip || null,
      userAgent: req.get("user-agent") || null,
    };

    const proposal = await proposalService.getProposalById(proposalId, ctx);

    res.status(200).json({
      success: true,
      data: proposal,
    });
  }),

  submitRevision: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new BadRequestError("Revised proposal document is required");
    }

    const actorId = req.user?.id;
    const actorRole = req.user?.role;

    if (!actorId || !actorRole) {
      throw new BadRequestError("Authentication required");
    }

    const proposalId = req.params.id;
    if (!proposalId || typeof proposalId !== "string") {
      throw new BadRequestError("Invalid proposal ID");
    }

    const fileUrl = `/uploads/proposals/${req.file.filename || Date.now()}_${req.file.originalname}`;

    const ctx: ProposalRequestContext = {
      actorId,
      actorRole,
      ipAddress: req.ip || null,
      userAgent: req.get("user-agent") || null,
    };

    const version = await proposalService.submitRevision(
      proposalId,
      {
        fileUrl,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        fileMimeType: req.file.mimetype,
        uploadedById: actorId,
      },
      ctx
    );

    res.status(201).json({
      success: true,
      data: version,
      message: "Revision submitted successfully",
    });
  }),

  submitReview: asyncHandler(async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    const actorRole = req.user?.role;

    if (!actorId || !actorRole) {
      throw new BadRequestError("Authentication required");
    }

    const proposalId = req.params.id;
    if (!proposalId || typeof proposalId !== "string") {
      throw new BadRequestError("Invalid proposal ID");
    }

    const ctx: ProposalRequestContext = {
      actorId,
      actorRole,
      ipAddress: req.ip || null,
      userAgent: req.get("user-agent") || null,
    };

    const review = await proposalService.submitReview(
      proposalId,
      {
        versionId: req.body.versionId,
        reviewerId: actorId,
        decision: req.body.decision,
        comments: req.body.comments,
        requiredCorrections: req.body.requiredCorrections,
      },
      ctx
    );

    res.status(201).json({
      success: true,
      data: review,
      message: "Review submitted successfully",
    });
  }),

  getProposalVersions: asyncHandler(async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    const actorRole = req.user?.role;

    if (!actorId || !actorRole) {
      throw new BadRequestError("Authentication required");
    }

    const proposalId = req.params.id;
    if (!proposalId || typeof proposalId !== "string") {
      throw new BadRequestError("Invalid proposal ID");
    }

    const ctx: ProposalRequestContext = {
      actorId,
      actorRole,
      ipAddress: req.ip || null,
      userAgent: req.get("user-agent") || null,
    };

    const versions = await proposalService.getProposalVersions(proposalId, ctx);

    res.status(200).json({
      success: true,
      data: versions,
    });
  }),

  getProposalReviews: asyncHandler(async (req: Request, res: Response) => {
    const actorId = req.user?.id;
    const actorRole = req.user?.role;

    if (!actorId || !actorRole) {
      throw new BadRequestError("Authentication required");
    }

    const proposalId = req.params.id;
    if (!proposalId || typeof proposalId !== "string") {
      throw new BadRequestError("Invalid proposal ID");
    }

    const ctx: ProposalRequestContext = {
      actorId,
      actorRole,
      ipAddress: req.ip || null,
      userAgent: req.get("user-agent") || null,
    };

    const reviews = await proposalService.getProposalReviews(proposalId, ctx);

    res.status(200).json({
      success: true,
      data: reviews,
    });
  }),
};
