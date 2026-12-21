import { Router } from "express";
import { UserRole } from "../../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../../middlewares/index.js";
import { auditController } from "../controllers/audit.controller.js";
import {
  auditLogFilterSchema,
  auditLogIdParamsSchema,
  listAuditLogsQuerySchema,
} from "../schemas/audit.schema.js";

export const auditRouter = Router();

auditRouter.use(
  authenticate,
  requireFirstLoginComplete,
  authorize(UserRole.SUPER_ADMIN, UserRole.DEPARTMENT_HEAD),
);

auditRouter.get(
  "/export",
  validate({ query: auditLogFilterSchema }),
  auditController.exportCsv,
);

auditRouter.get(
  "/",
  validate({ query: listAuditLogsQuerySchema }),
  auditController.list,
);

auditRouter.get(
  "/:id",
  validate({ params: auditLogIdParamsSchema }),
  auditController.getById,
);
