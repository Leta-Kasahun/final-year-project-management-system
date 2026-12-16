import { UserRole, type DocumentType } from "../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  hasPdfSignature,
  resolveSafeUploadPath,
  safeDeleteAbsoluteFile,
  sanitizeDownloadFilename,
  toRelativeUploadPath,
} from "../../../shared/index.js";
import {
  workspaceMutationRepository,
  workspaceQueryRepository,
} from "../repository/index.js";
import type {
  AuthorizedFileResult,
  GroupWorkspaceDto,
  ProjectDocumentDto,
  WorkspaceRequestContext,
} from "../types/index.js";
import {
  toProjectDocumentDto,
  toRepositoryReferenceDto,
} from "./workspace.mapper.js";

async function requireGroupAccess(
  groupId: string,
  ctx: WorkspaceRequestContext,
) {
  const group = await workspaceQueryRepository.findActiveGroup(groupId);
  if (!group) throw new NotFoundError("Project group not found");

  const { actorId, actorRole } = ctx;
  if (actorRole === UserRole.DEPARTMENT_HEAD) return group;

  if (actorRole === UserRole.ADVISOR) {
    if (!group.advisorAssignments.some((a) => a.advisor.userId === actorId)) {
      throw new ForbiddenError("You are not assigned to this group");
    }
    return group;
  }

  if (actorRole === UserRole.STUDENT) {
    if (!group.members.some((m) => m.student.userId === actorId)) {
      throw new ForbiddenError("You are not a member of this group");
    }
    return group;
  }

  throw new ForbiddenError("You do not have access to this group");
}

export const workspaceDocumentService = {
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
    const canUpload = isLeader && Boolean(approvedProposal);

    const [documents, repositoryRef] = await Promise.all([
      workspaceQueryRepository.findDocumentsByGroup(groupId),
      workspaceQueryRepository.findRepositoryByGroup(groupId),
    ]);

    return {
      groupId: group.id,
      groupName: group.name,
      isLeader,
      canUpload,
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
    ctx: WorkspaceRequestContext,
  ): Promise<ProjectDocumentDto> {
    if (!file) throw new BadRequestError("A PDF file is required");

    try {
      const group = await workspaceQueryRepository.findActiveGroup(groupId);
      if (!group) throw new NotFoundError("Project group not found");

      const membership = group.members.find(
        (m) => m.student.userId === ctx.actorId,
      );
      if (!membership?.isLeader) {
        throw new ForbiddenError(
          "Only the designated group leader can upload documents",
        );
      }

      const approvedProposal =
        await workspaceQueryRepository.findApprovedProposalByGroup(groupId);
      if (!approvedProposal) {
        throw new ForbiddenError(
          "Your group's proposal must be approved before submitting an SRS document",
        );
      }

      const isPdf = await hasPdfSignature(file.path);
      if (!isPdf) {
        throw new BadRequestError("Uploaded file is not a valid PDF document");
      }

      const relPath = toRelativeUploadPath(file.path);
      const safeName = sanitizeDownloadFilename(file.originalname);

      const doc = await workspaceMutationRepository.uploadDocumentVersion({
        groupId,
        type,
        fileName: safeName,
        filePath: relPath,
        mimeType: "application/pdf",
        fileSizeBytes: file.size,
        uploadedById: ctx.actorId,
        note,
        audit: {
          actorId: ctx.actorId,
          action: AuditAction.DOCUMENT_VERSION_UPLOADED,
          entityType: AuditEntityType.DOCUMENT_VERSION,
          entityId: groupId,
          metadata: { groupId, type },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      return toProjectDocumentDto(doc);
    } catch (error) {
      await safeDeleteAbsoluteFile(file.path);
      throw error;
    }
  },

  async getDocumentVersionFile(
    versionId: string,
    ctx: WorkspaceRequestContext,
  ): Promise<AuthorizedFileResult> {
    const version = await workspaceQueryRepository.findVersionById(versionId);
    if (!version) throw new NotFoundError("Document version not found");

    await requireGroupAccess(version.document.groupId, ctx);

    const absolutePath = resolveSafeUploadPath(version.filePath);
    return {
      absolutePath,
      downloadName: sanitizeDownloadFilename(version.fileName),
      mimeType: version.mimeType,
    };
  },
};
