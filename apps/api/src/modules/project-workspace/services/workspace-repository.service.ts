import { UserRole } from "../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/index.js";
import {
  workspaceMutationRepository,
  workspaceQueryRepository,
} from "../repository/index.js";
import type {
  RepositoryReferenceDto,
  WorkspaceRequestContext,
} from "../types/index.js";
import { toRepositoryReferenceDto } from "./workspace.mapper.js";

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

export const workspaceRepositoryService = {
  async registerOrUpdateRepository(
    groupId: string,
    url: string,
    ctx: WorkspaceRequestContext,
  ): Promise<RepositoryReferenceDto> {
    const group = await workspaceQueryRepository.findActiveGroup(groupId);
    if (!group) throw new NotFoundError("Project group not found");

    const membership = group.members.find(
      (m) => m.student.userId === ctx.actorId,
    );
    if (!membership?.isLeader) {
      throw new ForbiddenError(
        "Only the designated group leader can register or update the repository URL",
      );
    }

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
