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
  listWorkspacesQuerySchema,
  registerRepoBodySchema,
  updateDocumentStatusBodySchema,
  uploadDocumentBodySchema,
  versionIdParamsSchema,
} from "../schemas/index.js";

const WORKSPACE_READ_ROLES = [
  UserRole.STUDENT,
  UserRole.ADVISOR,
  UserRole.DEPARTMENT_HEAD,
  UserRole.SUPER_ADMIN,
] as const;

export const workspaceRouter = Router();

workspaceRouter.use(authenticate, requireFirstLoginComplete);

workspaceRouter.get(
  "/my-group",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  workspaceController.getMyWorkspace,
);

workspaceRouter.get(
  "/groups",
  authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD, UserRole.SUPER_ADMIN),
  validate({ query: listWorkspacesQuerySchema }),
  workspaceController.listWorkspaces,
);

workspaceRouter.get(
  "/groups/:groupId",
  authorize(...WORKSPACE_READ_ROLES),
  validate({ params: groupIdParamsSchema }),
  workspaceController.getGroupWorkspace,
);

workspaceRouter.post(
  "/groups/:groupId/documents/:type",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate({ params: documentTypeParamsSchema }),
  workspaceDocUpload.single("file"),
  validate({ body: uploadDocumentBodySchema }),
  workspaceController.uploadDocument,
);

workspaceRouter.put(
  "/groups/:groupId/documents/:type",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate({ params: documentTypeParamsSchema }),
  workspaceDocUpload.single("file"),
  validate({ body: uploadDocumentBodySchema }),
  workspaceController.replaceDraftFile,
);

workspaceRouter.post(
  "/groups/:groupId/documents/:type/submit",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate({ params: documentTypeParamsSchema }),
  workspaceController.submitDraftDocument,
);

workspaceRouter.delete(
  "/groups/:groupId/documents/:type",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate({ params: documentTypeParamsSchema }),
  workspaceController.deleteDraftDocument,
);

workspaceRouter.patch(
  "/groups/:groupId/documents/:type/status",
  authorize(UserRole.ADVISOR, UserRole.DEPARTMENT_HEAD, UserRole.SUPER_ADMIN),
  validate({
    params: documentTypeParamsSchema,
    body: updateDocumentStatusBodySchema,
  }),
  workspaceController.updateDocumentStatus,
);

workspaceRouter.get(
  "/groups/:groupId/documents/:type/history",
  authorize(...WORKSPACE_READ_ROLES),
  validate({ params: documentTypeParamsSchema }),
  workspaceController.getWorkspaceHistory,
);

workspaceRouter.get(
  "/versions/:versionId/file",
  authorize(...WORKSPACE_READ_ROLES),
  validate({ params: versionIdParamsSchema }),
  workspaceController.getVersionFile,
);

workspaceRouter.put(
  "/groups/:groupId/repository",
  authorize(UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate({ params: groupIdParamsSchema, body: registerRepoBodySchema }),
  workspaceController.registerRepository,
);

workspaceRouter.get(
  "/groups/:groupId/repository",
  authorize(...WORKSPACE_READ_ROLES),
  validate({ params: groupIdParamsSchema }),
  workspaceController.getRepository,
);
