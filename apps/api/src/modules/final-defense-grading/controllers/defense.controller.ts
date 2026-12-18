import type { Request, Response } from "express";
import { UnauthorizedError, asyncHandler } from "../../../shared/index.js";
import {
  defenseIdParamsSchema,
  listDefensesQuerySchema,
  listEligibleGroupsQuerySchema,
  type CreateDefenseInput,
  type SaveDraftGradesInput,
  type SubmitDefenseGradesInput,
  type UpdateDefenseInput,
} from "../schemas/index.js";
import { defenseContractService, defenseService } from "../services/index.js";
import type { DefenseRequestContext } from "../types/index.js";

function extractContext(req: Request): DefenseRequestContext {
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

export const defenseController = {
  listEligibleGroups: asyncHandler(async (req: Request, res: Response) => {
    const query = listEligibleGroupsQuerySchema.parse(req.query);
    const result = await defenseService.listEligibleGroups(query);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  listExaminers: asyncHandler(async (_req: Request, res: Response) => {
    const examiners = await defenseService.listExaminers();
    res.status(200).json({
      success: true,
      data: { examiners },
    });
  }),

  listDefenses: asyncHandler(async (req: Request, res: Response) => {
    const query = listDefensesQuerySchema.parse(req.query);
    const result = await defenseService.listDefenses(query);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  createDefense: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const defense = await defenseService.createDefense(
      req.body as CreateDefenseInput,
      ctx,
    );
    res.status(201).json({
      success: true,
      message: "Final defense record created successfully",
      data: { defense },
    });
  }),

  getDefenseById: asyncHandler(async (req: Request, res: Response) => {
    const { defenseId } = defenseIdParamsSchema.parse(req.params);
    const defense = await defenseService.getDefenseById(defenseId);
    res.status(200).json({
      success: true,
      data: { defense },
    });
  }),

  updateDefense: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { defenseId } = defenseIdParamsSchema.parse(req.params);
    const defense = await defenseService.updateDefense(
      defenseId,
      req.body as UpdateDefenseInput,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Final defense record updated successfully",
      data: { defense },
    });
  }),

  saveDraftGrades: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { defenseId } = defenseIdParamsSchema.parse(req.params);
    const defense = await defenseService.saveDraftGrades(
      defenseId,
      req.body as SaveDraftGradesInput,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Examiner draft grades saved successfully",
      data: { defense },
    });
  }),

  submitGrades: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { defenseId } = defenseIdParamsSchema.parse(req.params);
    const defense = await defenseService.submitGrades(
      defenseId,
      req.body as SubmitDefenseGradesInput,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Examiner grades submitted successfully",
      data: { defense },
    });
  }),

  getDefenseHistory: asyncHandler(async (req: Request, res: Response) => {
    const { defenseId } = defenseIdParamsSchema.parse(req.params);
    const history = await defenseService.getDefenseHistory(defenseId);
    res.status(200).json({
      success: true,
      data: { history },
    });
  }),

  downloadSrsMaterial: asyncHandler(async (req: Request, res: Response) => {
    const { defenseId } = defenseIdParamsSchema.parse(req.params);
    const file = await defenseService.getDefenseSrsFile(defenseId);
    const disposition = req.query.download === "true" ? "attachment" : "inline";
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${file.downloadName}"`,
    );
    res.sendFile(file.absolutePath);
  }),

  getDefenseGradingContract: asyncHandler(
    async (req: Request, res: Response) => {
      const { defenseId } = defenseIdParamsSchema.parse(req.params);
      const grades =
        await defenseContractService.getGradingInputsByDefenseId(defenseId);
      res.status(200).json({
        success: true,
        data: { grades },
      });
    },
  ),

  listSubmittedContractGrades: asyncHandler(
    async (req: Request, res: Response) => {
      const cycleId =
        typeof req.query.cycleId === "string" && req.query.cycleId.length > 0
          ? req.query.cycleId
          : undefined;
      const grades =
        await defenseContractService.listSubmittedGradingInputs(cycleId);
      res.status(200).json({
        success: true,
        data: { grades },
      });
    },
  ),
};
