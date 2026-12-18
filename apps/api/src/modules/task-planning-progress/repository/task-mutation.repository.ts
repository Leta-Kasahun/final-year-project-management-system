import {
  TaskProgressType,
  type Prisma,
  type TaskPriority,
  type TaskStatus,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { AuditAction, AuditEntityType } from "../../../shared/index.js";
import type { TaskActorContext } from "../types/index.js";
import { taskDetailSelect } from "./task.selects.js";

interface CreateTaskPersistenceInput {
  groupId: string;
  title: string;
  description: string;
  reportingWeek: number;
  deadline: Date;
  priority: TaskPriority;
  assigneeMemberIds: string[];
}

interface UpdateTaskPersistenceInput {
  title?: string;
  description?: string;
  reportingWeek?: number;
  deadline?: Date;
  priority?: TaskPriority;
  status?: TaskStatus;
}

export const taskMutationRepository = {
  createTask(input: CreateTaskPersistenceInput, ctx: TaskActorContext) {
    return prisma.$transaction(async (tx) => {
      const task = await tx.task.create({
        data: {
          groupId: input.groupId,
          createdById: ctx.actorId,
          title: input.title,
          description: input.description,
          reportingWeek: input.reportingWeek,
          deadline: input.deadline,
          priority: input.priority,
          ...(input.assigneeMemberIds.length > 0
            ? {
                assignments: {
                  createMany: {
                    data: input.assigneeMemberIds.map((groupMemberId) => ({
                      groupMemberId,
                    })),
                  },
                },
              }
            : {}),
        },
        select: { id: true, title: true, reportingWeek: true, priority: true },
      });

      await tx.taskHistory.create({
        data: {
          taskId: task.id,
          actorId: ctx.actorId,
          action: "TASK_CREATED",
          newValue: {
            title: input.title,
            reportingWeek: input.reportingWeek,
            deadline: input.deadline.toISOString(),
            priority: input.priority,
            assigneeMemberIds: input.assigneeMemberIds,
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action: AuditAction.TASK_CREATED,
          entityType: AuditEntityType.TASK,
          entityId: task.id,
          metadata: {
            groupId: input.groupId,
            reportingWeek: input.reportingWeek,
            advisorNotificationQueued: true,
          },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      return tx.task.findUniqueOrThrow({
        where: { id: task.id },
        select: taskDetailSelect,
      });
    });
  },

  updateTask(
    taskId: string,
    groupId: string,
    data: UpdateTaskPersistenceInput,
    oldValue: Prisma.InputJsonValue,
    newValue: Prisma.InputJsonValue,
    ctx: TaskActorContext,
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.task.update({
        where: { id: taskId },
        data,
      });

      await tx.taskHistory.create({
        data: {
          taskId,
          actorId: ctx.actorId,
          action: "TASK_UPDATED",
          oldValue,
          newValue,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action: AuditAction.TASK_UPDATED,
          entityType: AuditEntityType.TASK,
          entityId: taskId,
          metadata: { groupId, advisorNotificationQueued: true },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      return tx.task.findUniqueOrThrow({
        where: { id: taskId },
        select: taskDetailSelect,
      });
    });
  },

  assignMember(
    taskId: string,
    groupId: string,
    groupMemberId: string,
    ctx: TaskActorContext,
  ) {
    return prisma.$transaction(async (tx) => {
      const assignment = await tx.taskAssignment.create({
        data: { taskId, groupMemberId },
        select: { id: true },
      });

      await tx.taskHistory.create({
        data: {
          taskId,
          actorId: ctx.actorId,
          action: "MEMBER_ASSIGNED",
          newValue: { groupMemberId },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action: AuditAction.TASK_ASSIGNED,
          entityType: AuditEntityType.TASK_ASSIGNMENT,
          entityId: assignment.id,
          metadata: { taskId, groupId, groupMemberId, advisorNotificationQueued: true },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      return tx.task.findUniqueOrThrow({
        where: { id: taskId },
        select: taskDetailSelect,
      });
    });
  },

  removeAssignment(
    taskId: string,
    groupId: string,
    assignmentId: string,
    groupMemberId: string,
    ctx: TaskActorContext,
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.taskAssignment.delete({ where: { id: assignmentId } });

      await tx.taskHistory.create({
        data: {
          taskId,
          actorId: ctx.actorId,
          action: "MEMBER_UNASSIGNED",
          oldValue: { groupMemberId },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action: AuditAction.TASK_UNASSIGNED,
          entityType: AuditEntityType.TASK_ASSIGNMENT,
          entityId: assignmentId,
          metadata: { taskId, groupId, groupMemberId, advisorNotificationQueued: true },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      return tx.task.findUniqueOrThrow({
        where: { id: taskId },
        select: taskDetailSelect,
      });
    });
  },

  addProgressEntry(
    taskId: string,
    groupId: string,
    type: TaskProgressType,
    content: string,
    percentage: number | undefined,
    ctx: TaskActorContext,
  ) {
    const isAdvisor = type === TaskProgressType.ADVISOR_FEEDBACK;

    return prisma.$transaction(async (tx) => {
      const entry = await tx.taskProgress.create({
        data: {
          taskId,
          authorId: ctx.actorId,
          type,
          content,
          percentage: percentage ?? null,
        },
        select: { id: true },
      });

      await tx.taskHistory.create({
        data: {
          taskId,
          actorId: ctx.actorId,
          action: isAdvisor ? "ADVISOR_FEEDBACK_ADDED" : "PROGRESS_UPDATED",
          newValue: {
            type,
            ...(percentage !== undefined ? { percentage } : {}),
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: ctx.actorId,
          action: isAdvisor
            ? AuditAction.TASK_ADVISOR_FEEDBACK_ADDED
            : AuditAction.TASK_PROGRESS_ADDED,
          entityType: AuditEntityType.TASK_PROGRESS,
          entityId: entry.id,
          metadata: { taskId, groupId },
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        },
      });

      return tx.task.findUniqueOrThrow({
        where: { id: taskId },
        select: taskDetailSelect,
      });
    });
  },
};
