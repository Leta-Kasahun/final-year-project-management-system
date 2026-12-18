import type { Request, Response } from "express";
import type { DocumentType } from "../../../generated/prisma/client.js";
import { UnauthorizedError, asyncHandler } from "../../../shared/index.js";
import {
  listWorkspacesQuerySchema,
  type RegisterRepoInput,
  type UpdateDocumentStatusInput,
  type UploadDocumentInput,
} from "../schemas/index.js";
import {
  workspaceDocumentService,
  workspaceRepositoryService,
} from "../services/index.js";
import type { WorkspaceRequestContext } from "../types/index.js";

function extractContext(req: Request): WorkspaceRequestContext {
  if (!req.user) throw new UnauthorizedError();
  return {
    actorId: req.user.id,
    actorRole: req.user.role,
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  };
}

export const workspaceController = {
  getMyWorkspace: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const data = await workspaceDocumentService.getMyWorkspace(ctx);
    res.status(200).json({ success: true, data });
  }),

  listWorkspaces: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const query = listWorkspacesQuerySchema.parse(req.query);
    const result = await workspaceDocumentService.listWorkspaces(query, ctx);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getGroupWorkspace: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const data = await workspaceDocumentService.getGroupWorkspace(
      req.params.groupId as string,
      ctx,
    );
    res.status(200).json({ success: true, data });
  }),

  uploadDocument: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { note, submitMode } = req.body as UploadDocumentInput;
    const doc = await workspaceDocumentService.uploadDocumentVersion(
      req.params.groupId as string,
      req.params.type as DocumentType,
      req.file,
      note,
      submitMode,
      ctx,
    );
    res.status(200).json({
      success: true,
      message:
        doc.status === "DRAFT"
          ? "Document saved as draft"
          : "Document version uploaded successfully",
      data: { document: doc },
    });
  }),

  replaceDraftFile: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { note } = req.body as UploadDocumentInput;
    const doc = await workspaceDocumentService.replaceDraftFile(
      req.params.groupId as string,
      req.params.type as DocumentType,
      req.file,
      note,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Draft document PDF updated",
      data: { document: doc },
    });
  }),

  submitDraftDocument: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const doc = await workspaceDocumentService.submitDraftDocument(
      req.params.groupId as string,
      req.params.type as DocumentType,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Document submitted for review",
      data: { document: doc },
    });
  }),

  deleteDraftDocument: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const result = await workspaceDocumentService.deleteDraftDocument(
      req.params.groupId as string,
      req.params.type as DocumentType,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Draft document deleted",
      data: result,
    });
  }),

  updateDocumentStatus: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const input = req.body as UpdateDocumentStatusInput;
    const doc = await workspaceDocumentService.updateDocumentStatus(
      req.params.groupId as string,
      req.params.type as DocumentType,
      input,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Document status updated",
      data: { document: doc },
    });
  }),

  getWorkspaceHistory: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const data = await workspaceDocumentService.getWorkspaceHistory(
      req.params.groupId as string,
      req.params.type as DocumentType,
      ctx,
    );
    res.status(200).json({ success: true, data });
  }),

  getVersionFile: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const file = await workspaceDocumentService.getDocumentVersionFile(
      req.params.versionId as string,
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

  registerRepository: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { url } = req.body as RegisterRepoInput;
    const ref = await workspaceRepositoryService.registerOrUpdateRepository(
      req.params.groupId as string,
      url,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Repository registered successfully",
      data: { repository: ref },
    });
  }),

  getRepository: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const ref = await workspaceRepositoryService.getRepository(
      req.params.groupId as string,
      ctx,
    );
    res.status(200).json({ success: true, data: { repository: ref } });
  }),
};
