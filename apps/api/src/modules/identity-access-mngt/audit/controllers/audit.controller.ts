import type { Request, Response } from "express";
import { UnauthorizedError, asyncHandler } from "../../../../shared/index.js";
import {
  auditLogFilterSchema,
  auditLogIdParamsSchema,
  listAuditLogsQuerySchema,
} from "../schemas/audit.schema.js";
import { auditService } from "../services/audit.service.js";

function requireUser(req: Request) {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}

export const auditController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const query = listAuditLogsQuerySchema.parse(req.query);
    const result = await auditService.listLogs(query, user.role);
    res.status(200).json({ success: true, ...result });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const { id } = auditLogIdParamsSchema.parse(req.params);
    const data = await auditService.getLogById(id, user.role);
    res.status(200).json({ success: true, data });
  }),

  exportCsv: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const filters = auditLogFilterSchema.parse(req.query);
    const { filename, buffer } = await auditService.exportCsv(
      filters,
      user.role,
    );

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.status(200).send(buffer);
  }),
};
