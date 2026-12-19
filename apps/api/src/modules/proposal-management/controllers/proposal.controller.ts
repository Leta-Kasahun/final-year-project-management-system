import type { Request, Response } from "express";
import {
  BadRequestError,
  UnauthorizedError,
  asyncHandler,
} from "../../../shared/index.js";
import { listProposalsSchema } from "../schemas/index.js";
import {
  proposalReviewService,
  proposalSubmissionService,
} from "../services/index.js";
import type {
  ProposalRequestContext,
  ProposalSubmitMode,
} from "../types/index.js";

function extractContext(req: Request): ProposalRequestContext {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return {
    actorId: req.user.id,
    actorRole: req.user.role,
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  };
}

function requireParamId(value: string | string[] | undefined, label: string): string {
  if (!value || typeof value !== "string") {
    throw new BadRequestError(`Invalid ${label}`);
  }
  return value;
}

export const proposalController = {
  getMyPrerequisites: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const data = await proposalSubmissionService.getMyPrerequisites(ctx);
    res.status(200).json({ success: true, data });
  }),

  submitProposal: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const approvedTitleId =
      typeof req.body?.approvedTitleId === "string"
        ? req.body.approvedTitleId
        : undefined;
    const submitMode: ProposalSubmitMode =
      req.body?.submitMode === "DRAFT" ? "DRAFT" : "SUBMIT";

    const proposal = await proposalSubmissionService.submitProposal(
      approvedTitleId,
      submitMode,
      req.file,
      ctx,
    );

    res.status(201).json({
      success: true,
      data: proposal,
      message:
        submitMode === "DRAFT"
          ? "Proposal draft saved successfully"
          : "Proposal submitted successfully",
    });
  }),

  updateProposalFile: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const proposal = await proposalSubmissionService.updateProposalFile(
      proposalId,
      req.file,
      ctx,
    );

    res.status(200).json({
      success: true,
      data: proposal,
      message: "Proposal file updated successfully",
    });
  }),

  submitDraft: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const proposal = await proposalSubmissionService.submitDraft(proposalId, ctx);

    res.status(200).json({
      success: true,
      data: proposal,
      message: "Draft proposal submitted for review",
    });
  }),

  softDeleteProposal: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const result = await proposalSubmissionService.softDeleteProposal(
      proposalId,
      ctx,
    );

    res.status(200).json({
      success: true,
      data: result,
      message: "Proposal deleted successfully",
    });
  }),

  listProposals: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const query = listProposalsSchema.query.parse(req.query);
    const result = await proposalReviewService.listProposals(query, ctx);

    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getProposalById: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const proposal = await proposalReviewService.getProposalById(proposalId, ctx);

    res.status(200).json({ success: true, data: proposal });
  }),

  submitRevision: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const version = await proposalSubmissionService.submitRevision(
      proposalId,
      req.file,
      ctx,
    );

    res.status(201).json({
      success: true,
      data: version,
      message: "Revision submitted successfully",
    });
  }),

  submitReview: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const review = await proposalReviewService.submitReview(
      proposalId,
      {
        versionId: req.body.versionId,
        reviewerId: ctx.actorId,
        decision: req.body.decision,
        comments: req.body.comments,
        requiredCorrections: req.body.requiredCorrections,
      },
      ctx,
    );

    res.status(201).json({
      success: true,
      data: review,
      message: "Review submitted successfully",
    });
  }),

  getProposalVersions: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const versions = await proposalReviewService.getProposalVersions(
      proposalId,
      ctx,
    );

    res.status(200).json({ success: true, data: versions });
  }),

  getProposalReviews: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const reviews = await proposalReviewService.getProposalReviews(proposalId, ctx);

    res.status(200).json({ success: true, data: reviews });
  }),

  getProposalHistory: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const proposalId = requireParamId(req.params.id, "proposal ID");
    const history = await proposalReviewService.getProposalHistory(proposalId, ctx);

    res.status(200).json({ success: true, data: history });
  }),

  downloadVersionFile: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const versionId = requireParamId(req.params.versionId, "version ID");
    const file = await proposalReviewService.getAuthorizedVersionFile(
      versionId,
      ctx,
    );

    const disposition = req.query.download === "true" ? "attachment" : "inline";
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${file.downloadName}"`,
    );
    res.sendFile(file.absolutePath);
  }),
};
