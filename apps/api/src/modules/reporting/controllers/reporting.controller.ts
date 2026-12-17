import type { Request, Response } from "express";
import { UnauthorizedError, asyncHandler } from "../../../shared/index.js";
import {
  paginatedAcademicCycleQuerySchema,
  paginatedReportingQuerySchema,
  reportExportParamsSchema,
  reportExportQuerySchema,
  reportingFilterSchema,
  studentPerformanceQuerySchema,
} from "../schemas/reporting.schema.js";
import { reportingService } from "../services/reporting.service.js";
import { reportingExportService } from "../services/reporting-export.service.js";
import type { ReportingActor } from "../types/reporting.types.js";

function getActor(req: Request): ReportingActor {
  if (!req.user) throw new UnauthorizedError();
  return { id: req.user.id, role: req.user.role };
}

export const reportingController = {
  academicCycles: asyncHandler(async (_req: Request, res: Response) => {
    const data = await reportingService.listAcademicCycles();
    res.status(200).json({ success: true, data });
  }),

  departmentOverview: asyncHandler(async (req: Request, res: Response) => {
    const query = reportingFilterSchema.parse(req.query);
    const data = await reportingService.getDepartmentOverview(query);
    res.status(200).json({ success: true, data });
  }),

  groupProgress: asyncHandler(async (req: Request, res: Response) => {
    const query = paginatedReportingQuerySchema.parse(req.query);
    const data = await reportingService.getGroupProgress(query, getActor(req));
    res.status(200).json({ success: true, ...data });
  }),

  studentPerformance: asyncHandler(async (req: Request, res: Response) => {
    const query = studentPerformanceQuerySchema.parse(req.query);
    const data = await reportingService.getStudentPerformance(
      query,
      getActor(req),
    );
    res.status(200).json({ success: true, ...data });
  }),

  advisorWorkload: asyncHandler(async (req: Request, res: Response) => {
    const query = paginatedAcademicCycleQuerySchema.parse(req.query);
    const data = await reportingService.getAdvisorWorkload(query, getActor(req));
    res.status(200).json({ success: true, ...data });
  }),

  submissionApprovalStats: asyncHandler(async (req: Request, res: Response) => {
    const query = reportingFilterSchema.parse(req.query);
    const data = await reportingService.getSubmissionApprovalStats(query);
    res.status(200).json({ success: true, data });
  }),

  exportReport: asyncHandler(async (req: Request, res: Response) => {
    const { report } = reportExportParamsSchema.parse(req.params);
    const query = reportExportQuerySchema.parse(req.query);
    const result = await reportingExportService.generate(
      report,
      query,
      getActor(req),
    );
    res.setHeader("Content-Type", result.contentType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${result.filename}"`,
    );
    res.status(200).send(result.buffer);
  }),
};
