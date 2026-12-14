import type { Request, Response } from "express";
import { UnauthorizedError, asyncHandler } from "../../../shared/index.js";
import {
  departmentOverviewQuerySchema,
  listAdvisorFeedbackQuerySchema,
  listWeeklyReportsQuerySchema,
  supervisionGroupParamsSchema,
  supervisionReportParamsSchema,
  type CreateAdvisorFeedbackInput,
  type CreateWeeklyReportInput,
  type ReviewWeeklyReportInput,
  type SaveEvaluationsInput,
  type UpdateWeeklyReportInput,
} from "../schemas/index.js";
import { supervisionService } from "../services/index.js";
import type { SupervisionActorContext } from "../types/index.js";

function extractContext(req: Request): SupervisionActorContext {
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

export const supervisionController = {
  getConfig: asyncHandler(async (_req: Request, res: Response) => {
    res.status(200).json({ success: true, data: supervisionService.getConfig() });
  }),

  getAdvisorOverview: asyncHandler(async (req: Request, res: Response) => {
    const overview = await supervisionService.getAdvisorOverview(
      extractContext(req),
    );
    res.status(200).json({ success: true, data: overview });
  }),

  getDepartmentOverview: asyncHandler(async (req: Request, res: Response) => {
    const query = departmentOverviewQuerySchema.parse(req.query);
    const overview = await supervisionService.getDepartmentOverview(
      query,
      extractContext(req),
    );
    res.status(200).json({ success: true, data: overview });
  }),

  getGroupDetail: asyncHandler(async (req: Request, res: Response) => {
    const { groupId } = supervisionGroupParamsSchema.parse(req.params);
    const detail = await supervisionService.getGroupDetail(
      groupId,
      extractContext(req),
    );
    res.status(200).json({ success: true, data: detail });
  }),

  listReports: asyncHandler(async (req: Request, res: Response) => {
    const query = listWeeklyReportsQuerySchema.parse(req.query);
    const result = await supervisionService.listReports(
      query,
      extractContext(req),
    );
    res.status(200).json({ success: true, data: result });
  }),

  getReportById: asyncHandler(async (req: Request, res: Response) => {
    const { reportId } = supervisionReportParamsSchema.parse(req.params);
    const report = await supervisionService.getReportById(
      reportId,
      extractContext(req),
    );
    res.status(200).json({ success: true, data: { report } });
  }),

  createReport: asyncHandler(async (req: Request, res: Response) => {
    const report = await supervisionService.createReport(
      req.body as CreateWeeklyReportInput,
      extractContext(req),
    );
    res.status(201).json({
      success: true,
      message: "Weekly report draft created successfully",
      data: { report },
    });
  }),

  updateReport: asyncHandler(async (req: Request, res: Response) => {
    const { reportId } = supervisionReportParamsSchema.parse(req.params);
    const report = await supervisionService.updateReport(
      reportId,
      req.body as UpdateWeeklyReportInput,
      extractContext(req),
    );
    res.status(200).json({
      success: true,
      message: "Weekly report updated successfully",
      data: { report },
    });
  }),

  submitReport: asyncHandler(async (req: Request, res: Response) => {
    const { reportId } = supervisionReportParamsSchema.parse(req.params);
    const report = await supervisionService.submitReport(
      reportId,
      extractContext(req),
    );
    res.status(200).json({
      success: true,
      message: "Weekly report submitted successfully",
      data: { report },
    });
  }),

  reviewReport: asyncHandler(async (req: Request, res: Response) => {
    const { reportId } = supervisionReportParamsSchema.parse(req.params);
    const report = await supervisionService.reviewReport(
      reportId,
      req.body as ReviewWeeklyReportInput,
      extractContext(req),
    );
    res.status(200).json({
      success: true,
      message: "Weekly report reviewed successfully",
      data: { report },
    });
  }),

  saveEvaluations: asyncHandler(async (req: Request, res: Response) => {
    const { reportId } = supervisionReportParamsSchema.parse(req.params);
    const report = await supervisionService.saveEvaluations(
      reportId,
      req.body as SaveEvaluationsInput,
      extractContext(req),
    );
    res.status(200).json({
      success: true,
      message: "Student evaluations saved successfully",
      data: { report },
    });
  }),

  listFeedback: asyncHandler(async (req: Request, res: Response) => {
    const query = listAdvisorFeedbackQuerySchema.parse(req.query);
    const items = await supervisionService.listFeedback(
      query,
      extractContext(req),
    );
    res.status(200).json({ success: true, data: { items } });
  }),

  createFeedback: asyncHandler(async (req: Request, res: Response) => {
    const feedback = await supervisionService.createFeedback(
      req.body as CreateAdvisorFeedbackInput,
      extractContext(req),
    );
    res.status(201).json({
      success: true,
      message: "Supervision feedback recorded successfully",
      data: { feedback },
    });
  }),
};
