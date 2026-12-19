import {
  AuditAction,
  AuditEntityType,
} from "../../../shared/index.js";
import {
  workspaceMutationRepository,
  workspaceQueryRepository,
} from "../repository/index.js";
import type {
  RepositoryReferenceDto,
  WorkspaceRequestContext,
} from "../types/index.js";
import {
  requireGroupAccess,
  requireLeaderWithApprovedProposal,
} from "./workspace-access.helper.js";
import { toRepositoryReferenceDto } from "./workspace.mapper.js";

export const workspaceRepositoryService = {
  async registerOrUpdateRepository(
    groupId: string,
    url: string,
    ctx: WorkspaceRequestContext,
  ): Promise<RepositoryReferenceDto> {
    await requireLeaderWithApprovedProposal(
      groupId,
      ctx.actorId,
      "register or update the repository URL",
    );

    const existing =
      await workspaceQueryRepository.findRepositoryByGroup(groupId);
    const auditAction = existing
      ? AuditAction.REPOSITORY_UPDATED
      : AuditAction.REPOSITORY_REGISTERED;

    const normalizedUrl = new URL(url).href;

    const ref = await workspaceMutationRepository.upsertRepositoryReference({
      groupId,
      url: normalizedUrl,
      registeredById: ctx.actorId,
      audit: {
        actorId: ctx.actorId,
        action: auditAction,
        entityType: AuditEntityType.REPOSITORY_REFERENCE,
        entityId: groupId,
        metadata: { groupId, url: normalizedUrl },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    return toRepositoryReferenceDto(ref);
  },

  async getRepository(
    groupId: string,
    ctx: WorkspaceRequestContext,
  ): Promise<RepositoryReferenceDto | null> {
    await requireGroupAccess(groupId, ctx);
    const ref = await workspaceQueryRepository.findRepositoryByGroup(groupId);
    return ref ? toRepositoryReferenceDto(ref) : null;
  },
};
