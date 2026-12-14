import { UserRole } from "../../../generated/prisma/client.js";
import {
  ForbiddenError,
  NotFoundError,
} from "../../../shared/index.js";
import { advisorQueryRepository } from "../repository/index.js";
import type { SupervisionActorContext } from "../types/index.js";

export async function resolveAdvisorId(actorId: string): Promise<string> {
  const advisor = await advisorQueryRepository.findAdvisorByUserId(actorId);
  if (!advisor) {
    throw new ForbiddenError("Advisor profile is required for this action");
  }
  return advisor.id;
}

export async function assertAssignedGroup(
  advisorId: string,
  groupId: string,
) {
  const group = await advisorQueryRepository.findAssignedGroup(
    advisorId,
    groupId,
  );
  if (!group) {
    throw new NotFoundError("Assigned project group not found");
  }
  return group;
}

export async function assertGroupAccess(
  groupId: string,
  ctx: SupervisionActorContext,
): Promise<{
  group: NonNullable<
    Awaited<ReturnType<typeof advisorQueryRepository.findAssignedGroup>>
  >;
  advisorId: string | null;
}> {
  if (ctx.actorRole === UserRole.DEPARTMENT_HEAD) {
    const group = await advisorQueryRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundError("Project group not found");
    }
    return { group, advisorId: null };
  }

  if (ctx.actorRole !== UserRole.ADVISOR) {
    throw new ForbiddenError(
      "Only advisors and department heads can access supervision records",
    );
  }

  const advisorId = await resolveAdvisorId(ctx.actorId);
  const group = await assertAssignedGroup(advisorId, groupId);
  return { group, advisorId };
}
