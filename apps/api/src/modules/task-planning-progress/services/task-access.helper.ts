import { UserRole } from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/index.js";
import { taskQueryRepository } from "../repository/index.js";
import type { TaskActorContext } from "../types/index.js";

export async function assertGroupReadAccess(
  groupId: string,
  ctx: TaskActorContext,
) {
  const group = await taskQueryRepository.findGroupAccessContext(groupId);
  if (!group) {
    throw new NotFoundError("Project group not found");
  }

  if (ctx.actorRole === UserRole.DEPARTMENT_HEAD) {
    return group;
  }

  if (ctx.actorRole === UserRole.STUDENT) {
    const isMember = group.members.some(
      (member) => member.student.userId === ctx.actorId,
    );
    if (!isMember) {
      throw new ForbiddenError("You are not an active member of this group");
    }
    return group;
  }

  if (ctx.actorRole === UserRole.ADVISOR) {
    const isAdvisor = group.advisorAssignments.some(
      (assignment) => assignment.advisor.userId === ctx.actorId,
    );
    if (!isAdvisor) {
      throw new ForbiddenError("You are not assigned as advisor for this group");
    }
    return group;
  }

  throw new ForbiddenError("Your role cannot access group tasks");
}

export async function assertStudentGroupAccess(
  groupId: string,
  ctx: TaskActorContext,
) {
  if (ctx.actorRole !== UserRole.STUDENT) {
    throw new ForbiddenError("Only group students can perform this action");
  }

  const group = await assertGroupReadAccess(groupId, ctx);
  if (!group.isActive) {
    throw new BadRequestError("Cannot modify tasks for an inactive project group");
  }
  return group;
}

export async function assertAdvisorGroupAccess(
  groupId: string,
  ctx: TaskActorContext,
) {
  if (ctx.actorRole !== UserRole.ADVISOR) {
    throw new ForbiddenError("Only the assigned advisor can provide task feedback");
  }

  return assertGroupReadAccess(groupId, ctx);
}
