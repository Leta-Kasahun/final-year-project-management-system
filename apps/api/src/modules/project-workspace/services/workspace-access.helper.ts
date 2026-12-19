import { UserRole } from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  hasPdfSignature,
  safeDeleteAbsoluteFile,
  sanitizeDownloadFilename,
  toRelativeUploadPath,
} from "../../../shared/index.js";
import { workspaceQueryRepository } from "../repository/index.js";
import type { WorkspaceRequestContext } from "../types/index.js";

export async function requireGroupAccess(
  groupId: string,
  ctx: WorkspaceRequestContext,
) {
  const group = await workspaceQueryRepository.findActiveGroup(groupId);
  if (!group || !group.isActive) {
    throw new NotFoundError("Project group not found");
  }

  const { actorId, actorRole } = ctx;
  if (
    actorRole === UserRole.DEPARTMENT_HEAD ||
    actorRole === UserRole.SUPER_ADMIN
  ) {
    return group;
  }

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

export async function requireLeaderWithApprovedProposal(
  groupId: string,
  actorId: string,
  actionLabel: string,
) {
  const group = await workspaceQueryRepository.findActiveGroup(groupId);
  if (!group || !group.isActive) {
    throw new NotFoundError("Project group not found");
  }

  const membership = group.members.find((m) => m.student.userId === actorId);
  if (!membership?.isLeader) {
    throw new ForbiddenError(
      `Only the designated group leader can ${actionLabel}`,
    );
  }

  const approvedProposal =
    await workspaceQueryRepository.findApprovedProposalByGroup(groupId);
  if (!approvedProposal) {
    throw new ForbiddenError(
      "Your group's proposal must be approved before accessing workspace submissions",
    );
  }

  return group;
}

export async function validateUploadedWorkspacePdf(
  file: Express.Multer.File | undefined,
): Promise<{
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSizeBytes: number;
}> {
  if (!file || !file.path) {
    throw new BadRequestError("A PDF file is required");
  }

  const isPdf = await hasPdfSignature(file.path);
  if (!isPdf) {
    await safeDeleteAbsoluteFile(file.path);
    throw new BadRequestError("Uploaded file is not a valid PDF document");
  }

  return {
    fileName: sanitizeDownloadFilename(file.originalname),
    filePath: toRelativeUploadPath(file.path),
    mimeType: "application/pdf",
    fileSizeBytes: file.size,
  };
}
