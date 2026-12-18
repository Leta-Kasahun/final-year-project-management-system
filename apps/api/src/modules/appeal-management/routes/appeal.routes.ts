import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  appealPdfUpload,
} from "../../../middlewares/index.js";
import { appealController } from "../controllers/appeal.controller.js";

export const appealRouter = Router();

appealRouter.use(authenticate, requireFirstLoginComplete);

appealRouter.get(
  "/",
  authorize(UserRole.STUDENT),
  appealController.listMine,
);

appealRouter.post(
  "/",
  authorize(UserRole.STUDENT),
  appealController.submit,
);

appealRouter.post(
  "/:appealId/document",
  authorize(UserRole.STUDENT),
  appealPdfUpload.single("file"),
  appealController.uploadDocument,
);

appealRouter.patch(
  "/:appealId/status",
  authorize(UserRole.EXAMINER_COMMITTEE),
  appealController.updateStatus,
);

appealRouter.post(
  "/:appealId/decision",
  authorize(UserRole.EXAMINER_COMMITTEE),
  appealController.recordDecision,
);

appealRouter.post(
  "/:appealId/revision",
  authorize(UserRole.EXAMINER_COMMITTEE),
  appealController.reviseResult,
);
