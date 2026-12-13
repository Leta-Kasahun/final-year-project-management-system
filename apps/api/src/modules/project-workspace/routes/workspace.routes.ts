import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
  workspaceDocUpload,
} from "../../../middlewares/index.js";
import { workspaceController } from "../controllers/index.js";
import {
  documentTypeParamsSchema,
  groupIdParamsSchema,
  registerRepoBodySchema,
  uploadDocumentBodySchema,
  versionIdParamsSchema,
} from "../schemas/index.js";

export const workspaceRouter = Router();

workspaceRouter.use(authenticate, requireFirstLoginComplete);

workspaceRouter.get(
  "/groups/:groupId",
  authorize(UserRole.STUDENT, UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  validate({ params: groupIdParamsSchema }),
  workspaceController.getGroupWorkspace,
);

workspaceRouter.post(
  "/groups/:groupId/documents/:type",
  authorize(UserRole.STUDENT),
  validate({ params: documentTypeParamsSchema, body: uploadDocumentBodySchema }),
  workspaceDocUpload.single("file"),
  workspaceController.uploadDocument,
);

workspaceRouter.get(
  "/versions/:versionId/file",
  authorize(UserRole.STUDENT, UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  validate({ params: versionIdParamsSchema }),
  workspaceController.getVersionFile,
);

workspaceRouter.put(
  "/groups/:groupId/repository",
  authorize(UserRole.STUDENT),
  validate({ params: groupIdParamsSchema, body: registerRepoBodySchema }),
  workspaceController.registerRepository,
);

workspaceRouter.get(
  "/groups/:groupId/repository",
  authorize(UserRole.STUDENT, UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD),
  validate({ params: groupIdParamsSchema }),
  workspaceController.getRepository,
);
