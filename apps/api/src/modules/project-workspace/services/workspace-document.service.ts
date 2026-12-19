import { promises as fs } from "node:fs";
import { UserRole, type DocumentType } from "../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  emitDomainEvent,
  resolveSafeUploadPath,
  safeDeleteAbsoluteFile,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import {
  workspaceMutationRepository,
  workspaceQueryRepository,
} from "../repository/index.js";
import type {
  ListWorkspacesQueryInput,
  UpdateDocumentStatusInput,
} from "../schemas/index.js";
import type {
  AuthorizedFileResult,
  DocumentHistoryEventDto,
  GroupWorkspaceDto,
  ListWorkspacesResult,
  ProjectDocumentDto,
  WorkspaceRequestContext,
} from "../types/index.js";
import {
  requireGroupAccess,
  requireLeaderWithApprovedProposal,
  validateUploadedWorkspacePdf,
} from "./workspace-access.helper.js";
import {
  toDocumentHistoryEventDto,
  toProjectDocumentDto,
  toRepositoryReferenceDto,
  toWorkspaceListItemDto,
} from "./workspace.mapper.js";

function normalizeStoredUploadPath(rawPath: string): string {
  return rawPath.replace(/^\/+uploads\/+/i, "");
}

export const workspaceDocumentService = {
  async getMyWorkspace(
    ctx: WorkspaceRequestContext,
  ): Promise<GroupWorkspaceDto> {
    const membership = await workspaceQueryRepository.findActiveStudentGroup(
      ctx.actorId,
    );
    if (!membership) {
      throw new NotFoundError(
        "You must belong to an active project group before accessing the workspace",
      );
    }

    return this.getGroupWorkspace(membership.groupId, ctx);
  },

  async listWorkspaces(
    query: ListWorkspacesQueryInput,
    ctx: WorkspaceRequestContext,
  ): Promise<ListWorkspacesResult> {
    if (
      ctx.actorRole !== UserRole.ADVISOR &&
      ctx.actorRole !== UserRole.DEPARTMENT_HEAD &&
      ctx.actorRole !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenError(
        "Only Advisors and Department Head can list group workspaces",
      );
    }

    const advisorUserId =
      ctx.actorRole === UserRole.ADVISOR ? ctx.actorId : undefined;
    const { items, total } = await workspaceQueryRepository.listWorkspaces(
      query,
      advisorUserId,
    );

    return {
      items: items.map(toWorkspaceListItemDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getGroupWorkspace(
    groupId: string,
    ctx: WorkspaceRequestContext,
  ): Promise<GroupWorkspaceDto> {
    const group = await requireGroupAccess(groupId, ctx);

    const isLeader =
      ctx.actorRole === UserRole.STUDENT
        ? Boolean(
            group.members.find((m) => m.student.userId === ctx.actorId)
              ?.isLeader,
          )
        : false;

    const approvedProposal =
      await workspaceQueryRepository.findApprovedProposalByGroup(groupId);
    const hasApprovedProposal = Boolean(approvedProposal);
    const canUpload = isLeader && hasApprovedProposal;
    const lockReason = hasApprovedProposal
      ? null
      : "Your group's proposal must be approved before submitting workspace documents or repository links.";

    const includeDrafts =
      ctx.actorRole === UserRole.STUDENT ||
      ctx.actorRole === UserRole.SUPER_ADMIN;

    const [documents, repositoryRef] = await Promise.all([
      workspaceQueryRepository.findDocumentsByGroup(groupId, includeDrafts),
      workspaceQueryRepository.findRepositoryByGroup(groupId),
    ]);

    return {
      groupId: group.id,
      groupName: group.name,
      academicCycleName: group.academicCycle.name,
      isLeader,
      canUpload,
      hasApprovedProposal,
      lockReason,
      documents: documents.map(toProjectDocumentDto),
      repositoryReference: repositoryRef
        ? toRepositoryReferenceDto(repositoryRef)
        : null,
    };
  },

  async uploadDocumentVersion(
    groupId: string,
    type: DocumentType,
    file: Express.Multer.File | undefined,
    note: string | undefined,
    submitMode: "DRAFT" | "SUBMITTED" | undefined,
    ctx: WorkspaceRequestContext,
  ): Promise<ProjectDocumentDto> {
    if (!file) throw new BadRequestError("A PDF file is required");

    try {
      await requireLeaderWithApprovedProposal(
        groupId,
        ctx.actorId,
        "upload documents",
      );

      const existing =
        await workspaceQueryRepository.findDocumentByGroupAndType(groupId, type);
      if (existing?.status === "DRAFT") {
        throw new BadRequestError(
          "A draft document already exists. Replace its PDF or submit it for review.",
        );
      }

      const validated = await validateUploadedWorkspacePdf(file);
      const initialStatus = submitMode ?? "DRAFT";
      const auditAction =
        !existing && initialStatus === "DRAFT"
          ? AuditAction.DOCUMENT_DRAFT_SAVED
          : AuditAction.DOCUMENT_VERSION_UPLOADED;

      const doc = await workspaceMutationRepository.uploadDocumentVersion({
        groupId,
        type,
        initialStatus,
        ...validated,
        uploadedById: ctx.actorId,
        note,
        audit: {
          actorId: ctx.actorId,
          action: auditAction,
          entityType: AuditEntityType.PROJECT_DOCUMENT,
          entityId: groupId,
          metadata: { groupId, type, status: existing ? "SUBMITTED" : initialStatus },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      const dto = toProjectDocumentDto(doc);
      if (dto.status === "SUBMITTED") {
        emitDomainEvent("workspace:srs-submitted", {
          groupId,
          versionNumber: dto.currentVersion?.versionNumber ?? 1,
        });
      }
      return dto;
    } catch (error) {
      await safeDeleteAbsoluteFile(file.path);
      throw error;
    }
  },

  async replaceDraftFile(
    groupId: string,
    type: DocumentType,
    file: Express.Multer.File | undefined,
    note: string | undefined,
    ctx: WorkspaceRequestContext,
  ): Promise<ProjectDocumentDto> {
    if (!file) throw new BadRequestError("A PDF file is required");

    try {
      await requireLeaderWithApprovedProposal(
        groupId,
        ctx.actorId,
        "replace the draft document",
      );

      const existing =
        await workspaceQueryRepository.findDocumentByGroupAndType(groupId, type);
      if (!existing) {
        throw new NotFoundError("Document not found");
      }
      if (existing.status !== "DRAFT" || !existing.currentVersion) {
        throw new BadRequestError(
          "Only draft documents can have their PDF replaced",
        );
      }

      const oldPath = existing.currentVersion.filePath;
      const validated = await validateUploadedWorkspacePdf(file);

      const updated = await workspaceMutationRepository.replaceDraftVersionFile({
        documentId: existing.id,
        versionId: existing.currentVersion.id,
        ...validated,
        uploadedById: ctx.actorId,
        note: note ?? existing.currentVersion.note ?? undefined,
        audit: {
          actorId: ctx.actorId,
          action: AuditAction.DOCUMENT_FILE_UPDATED,
          entityType: AuditEntityType.PROJECT_DOCUMENT,
          entityId: existing.id,
          metadata: { groupId, type, versionId: existing.currentVersion.id },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      try {
        await safeDeleteAbsoluteFile(
          resolveSafeUploadPath(normalizeStoredUploadPath(oldPath)),
        );
      } catch {
        // Ignore cleanup failure for stale paths
      }

      return toProjectDocumentDto(updated);
    } catch (error) {
      await safeDeleteAbsoluteFile(file.path);
      throw error;
    }
  },

  async submitDraftDocument(
    groupId: string,
    type: DocumentType,
    ctx: WorkspaceRequestContext,
  ): Promise<ProjectDocumentDto> {
    await requireLeaderWithApprovedProposal(
      groupId,
      ctx.actorId,
      "submit the draft document",
    );

    const existing = await workspaceQueryRepository.findDocumentByGroupAndType(
      groupId,
      type,
    );
    if (!existing) {
      throw new NotFoundError("Document not found");
    }
    if (existing.status !== "DRAFT" || !existing.currentVersionId) {
      throw new BadRequestError("Only draft documents can be submitted");
    }

    const updated = await workspaceMutationRepository.submitDraftDocument({
      documentId: existing.id,
      audit: {
        actorId: ctx.actorId,
        action: AuditAction.DOCUMENT_SUBMITTED,
        entityType: AuditEntityType.PROJECT_DOCUMENT,
        entityId: existing.id,
        metadata: { groupId, type, status: "SUBMITTED" },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    const dto = toProjectDocumentDto(updated);
    emitDomainEvent("workspace:srs-submitted", {
      groupId,
      versionNumber: dto.currentVersion?.versionNumber ?? 1,
    });
    return dto;
  },

  async deleteDraftDocument(
    groupId: string,
    type: DocumentType,
    ctx: WorkspaceRequestContext,
  ): Promise<{ id: string }> {
    await requireLeaderWithApprovedProposal(
      groupId,
      ctx.actorId,
      "delete the draft document",
    );

    const existing = await workspaceQueryRepository.findDocumentByGroupAndType(
      groupId,
      type,
    );
    if (!existing) {
      throw new NotFoundError("Document not found");
    }
    if (existing.status !== "DRAFT") {
      throw new BadRequestError(
        "Only draft documents can be deleted after creation",
      );
    }

    const versionPaths = existing.versions.map((v) => v.filePath);
    const result = await workspaceMutationRepository.deleteDraftDocument({
      documentId: existing.id,
      audit: {
        actorId: ctx.actorId,
        action: AuditAction.DOCUMENT_DRAFT_DELETED,
        entityType: AuditEntityType.PROJECT_DOCUMENT,
        entityId: groupId,
        metadata: { groupId, type, deletedDocumentId: existing.id },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    for (const storedPath of versionPaths) {
      try {
        await safeDeleteAbsoluteFile(
          resolveSafeUploadPath(normalizeStoredUploadPath(storedPath)),
        );
      } catch {
        // Ignore cleanup failure for stale paths
      }
    }

    return result;
  },

  async updateDocumentStatus(
    groupId: string,
    type: DocumentType,
    input: UpdateDocumentStatusInput,
    ctx: WorkspaceRequestContext,
  ): Promise<ProjectDocumentDto> {
    if (
      ctx.actorRole !== UserRole.ADVISOR &&
      ctx.actorRole !== UserRole.DEPARTMENT_HEAD &&
      ctx.actorRole !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenError(
        "Only assigned Advisors or Department Head can review documents",
      );
    }

    await requireGroupAccess(groupId, ctx);

    const existing = await workspaceQueryRepository.findDocumentByGroupAndType(
      groupId,
      type,
    );
    if (!existing) {
      throw new NotFoundError("Document not found");
    }
    if (existing.status === "DRAFT") {
      throw new BadRequestError(
        "Draft documents must be submitted before review",
      );
    }

    const updated = await workspaceMutationRepository.updateDocumentStatus({
      documentId: existing.id,
      status: input.status,
      audit: {
        actorId: ctx.actorId,
        action: AuditAction.DOCUMENT_STATUS_UPDATED,
        entityType: AuditEntityType.PROJECT_DOCUMENT,
        entityId: existing.id,
        metadata: {
          groupId,
          type,
          status: input.status,
          ...(input.comment ? { comment: input.comment } : {}),
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    if (
      input.status === "UNDER_REVIEW" ||
      input.status === "APPROVED" ||
      input.status === "REVISION_REQUESTED"
    ) {
      emitDomainEvent("workspace:srs-reviewed", {
        groupId,
        status: input.status,
      });
    }

    return toProjectDocumentDto(updated);
  },

  async getWorkspaceHistory(
    groupId: string,
    type: DocumentType,
    ctx: WorkspaceRequestContext,
  ): Promise<DocumentHistoryEventDto[]> {
    await requireGroupAccess(groupId, ctx);

    const [doc, repo] = await Promise.all([
      workspaceQueryRepository.findDocumentByGroupAndType(groupId, type),
      workspaceQueryRepository.findRepositoryByGroup(groupId),
    ]);

    const canViewDraft =
      ctx.actorRole === UserRole.STUDENT ||
      ctx.actorRole === UserRole.SUPER_ADMIN;
    const visibleDoc = doc && (doc.status !== "DRAFT" || canViewDraft) ? doc : null;

    const events = await workspaceQueryRepository.getWorkspaceHistory(
      groupId,
      visibleDoc?.id ?? null,
      visibleDoc ? visibleDoc.versions.map((v) => v.id) : [],
      repo?.id ?? null,
    );

    return events.map(toDocumentHistoryEventDto);
  },

  async getDocumentVersionFile(
    versionId: string,
    ctx: WorkspaceRequestContext,
  ): Promise<AuthorizedFileResult> {
    const version = await workspaceQueryRepository.findVersionById(versionId);
    if (!version) throw new NotFoundError("Document version not found");

    if (
      version.document.status === "DRAFT" &&
      ctx.actorRole !== UserRole.STUDENT &&
      ctx.actorRole !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenError(
        "Draft documents are only visible to the submitting student group",
      );
    }

    await requireGroupAccess(version.document.groupId, ctx);

    const absolutePath = resolveSafeUploadPath(
      normalizeStoredUploadPath(version.filePath),
    );
    try {
      await fs.access(absolutePath);
    } catch {
      throw new NotFoundError("Stored document PDF file could not be found on server");
    }

    return {
      absolutePath,
      downloadName: sanitizeDownloadFilename(version.fileName),
      mimeType: version.mimeType,
    };
  },
};
