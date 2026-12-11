import type { Request, Response } from "express";
import { UnauthorizedError, asyncHandler } from "../../../shared/index.js";
import {
  listTitleRoundsQuerySchema,
  monitoringQuerySchema,
  myGroupTitlesQuerySchema,
  slotUploadParamsSchema,
} from "../schemas/index.js";
import type {
  SaveTitleDraftInput,
  SubmitTitleDecisionInput,
} from "../schemas/index.js";
import { titleReviewService, titleStudentService } from "../services/index.js";
import type { TitleRequestContext } from "../types/index.js";

function extractContext(req: Request): TitleRequestContext {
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

export const titleController = {
  getMyGroup: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const query = myGroupTitlesQuerySchema.parse(req.query);
    const data = await titleStudentService.getMyGroupTitles(ctx, query.groupId);
    res.status(200).json({ success: true, data });
  }),

  saveDraft: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const round = await titleStudentService.saveDraft(
      req.body as SaveTitleDraftInput,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Title draft saved",
      data: { round },
    });
  }),

  uploadSlotFile: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const params = slotUploadParamsSchema.parse(req.params);
    const round = await titleStudentService.uploadSlotPdf(
      params.roundId,
      params.slotIndex,
      req.file,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: `PDF uploaded for title slot ${params.slotIndex}`,
      data: { round },
    });
  }),

  submitRound: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const round = await titleStudentService.submitRound(
      req.params.roundId as string,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Title submission round submitted for examination",
      data: { round },
    });
  }),

  listRounds: asyncHandler(async (req: Request, res: Response) => {
    const query = listTitleRoundsQuerySchema.parse(req.query);
    const result = await titleReviewService.listRounds(query);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getRoundById: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const data = await titleReviewService.getRoundById(
      req.params.roundId as string,
      ctx,
    );
    res.status(200).json({ success: true, data });
  }),

  startReview: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const round = await titleReviewService.startReview(
      req.params.roundId as string,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Round marked as under review",
      data: { round },
    });
  }),

  recordDecision: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const round = await titleReviewService.recordDecision(
      req.params.roundId as string,
      req.body as SubmitTitleDecisionInput,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Title examination decision recorded",
      data: { round },
    });
  }),

  listMonitoring: asyncHandler(async (req: Request, res: Response) => {
    const query = monitoringQuerySchema.parse(req.query);
    const result = await titleReviewService.listMonitoring(query);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getApprovedTitle: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const data = await titleReviewService.getApprovedTitle(
      req.params.groupId as string,
      ctx,
    );
    res.status(200).json({ success: true, data });
  }),

  downloadFile: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const file = await titleReviewService.getAuthorizedTitleFile(
      req.params.titleId as string,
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
