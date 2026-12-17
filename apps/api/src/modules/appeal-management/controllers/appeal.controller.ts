import type { Request, Response } from "express";
import {
  BadRequestError,
  UnauthorizedError,
  asyncHandler,
} from "../../../shared/index.js";
import {
  submitAppealBodySchema,
  listAppealsQuerySchema,
  appealIdParamsSchema,
  appealDecisionBodySchema,
  updateAppealStatusBodySchema,
  reviseResultBodySchema,
} from "../schemas/appeal.schema.js";
import { appealService } from "../services/appeal.service.js";

export const appealController = {
  submit: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();

    const body = submitAppealBodySchema.parse(req.body);
    const appeal = await appealService.submitAppeal(req.user.id, {
      gradeId: body.gradeId,
      explanation: body.explanation,
      ...(body.componentId ? { componentId: body.componentId } : {}),
    });

    res.status(201).json({
      success: true,
      message: "Appeal submitted successfully.",
      data: appeal,
    });
  }),

  listMine: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();

    const query = listAppealsQuerySchema.parse(req.query);
    const result = await appealService.listMyAppeals(
      req.user.id,
      query.page,
      query.limit,
    );

    res.status(200).json({
      success: true,
      message: "Appeal history retrieved successfully.",
      data: result,
    });
  }),

  uploadDocument: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();

    const params = appealIdParamsSchema.parse(req.params);
    if (!req.file) {
      throw new BadRequestError("Please select a PDF document to upload.");
    }

    const appeal = await appealService.uploadSupportingDocument(
      req.user.id,
      params.appealId,
      req.file,
    );

    res.status(200).json({
      success: true,
      message: "Supporting document uploaded successfully.",
      data: appeal,
    });
  }),

  recordDecision: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();

    const params = appealIdParamsSchema.parse(req.params);
    const body = appealDecisionBodySchema.parse(req.body);

    const decision = await appealService.recordDecision(
      req.user.id,
      params.appealId,
      body.outcome,
      body.explanation,
    );

    res.status(201).json({
      success: true,
      message: "Appeal decision recorded successfully.",
      data: decision,
    });
  }),

  updateStatus: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();

    const params = appealIdParamsSchema.parse(req.params);
    const body = updateAppealStatusBodySchema.parse(req.body);
    const appeal = await appealService.updateStatus(
      params.appealId,
      body.status,
    );

    res.status(200).json({
      success: true,
      message: "Appeal status updated successfully.",
      data: appeal,
    });
  }),

  reviseResult: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedError();

    const params = appealIdParamsSchema.parse(req.params);
    const body = reviseResultBodySchema.parse(req.body);

    const revision = await appealService.reviseResult({
      appealId: params.appealId,
      authorizedById: req.user.id,
      revisedScore: body.revisedScore,
      ...(body.revisedComments !== undefined ? { revisedComments: body.revisedComments } : {}),
      reason: body.reason,
    });

    res.status(201).json({
      success: true,
      message: "Result revised successfully.",
      data: revision,
    });
  }),
};

