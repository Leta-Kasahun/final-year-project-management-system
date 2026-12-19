import { prisma } from "../../../lib/prisma.js";
import { notificationService } from "../../notification-management/index.js";
import {
  NotificationType,
  TaskProgressType,
  UserRole,
  type Prisma,
  type TaskPriority,
  type TaskStatus,
} from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  emitDomainEvent,
} from "../../../shared/index.js";
import {
  taskMutationRepository,
  taskQueryRepository,
} from "../repository/index.js";
import type {
  AdvisorFeedbackInput,
  AssignTaskInput,
  CreateTaskInput,
  ListTasksInput,
  StudentProgressInput,
  UpdateTaskInput,
} from "../schemas/index.js";
import type {
  AccessibleTaskGroup,
  TaskActorContext,
  TaskDetail,
  TaskListResult,
} from "../types/index.js";
import {
  assertAdvisorGroupAccess,
  assertGroupReadAccess,
  assertStudentGroupAccess,
} from "./task-access.helper.js";
import { mapTaskDetail, mapTaskSummary } from "./task-mapper.js";

async function notifyGroupAdvisors(
  groupId: string,
  title: string,
  message: string,
): Promise<void> {
  try {
    const group = await prisma.projectGroup.findUnique({
      where: { id: groupId },
      select: {
        advisorAssignments: {
          select: {
            advisor: {
              select: { userId: true },
            },
          },
        },
      },
    });

    const advisorIds = [
      ...new Set(
        (group?.advisorAssignments ?? []).map(
          (assignment) => assignment.advisor.userId,
        ),
      ),
    ];

    await Promise.all(
      advisorIds.map((recipientId) =>
        notificationService.createNotification({
          recipientId,
          title,
          message,
          type: NotificationType.TASK_PLAN_CHANGED,
        }),
      ),
    );
  } catch (error) {
    console.error("Could not create task advisor notification:", error);
  }
}

export const taskService = {
  async getAccessibleGroups(
    ctx: TaskActorContext,
  ): Promise<AccessibleTaskGroup[]> {
    const groups = await taskQueryRepository.findAccessibleGroups(
      ctx.actorId,
      ctx.actorRole,
    );

    return groups.map((group) => ({
      id: group.id,
      name: group.name,
      academicCycleName: group.academicCycle.name,
      members: group.members.map((member) => ({
        groupMemberId: member.id,
        isLeader: member.isLeader,
        student: member.student.user,
      })),
    }));
  },

  async listTasks(
    query: ListTasksInput,
    ctx: TaskActorContext,
  ): Promise<TaskListResult> {
    if (query.groupId) {
      await assertGroupReadAccess(query.groupId, ctx);
    }

    let accessibleGroupIds: string[] | null = null;
    if (ctx.actorRole !== UserRole.DEPARTMENT_HEAD) {
      const groups = await taskQueryRepository.findAccessibleGroups(
        ctx.actorId,
        ctx.actorRole,
      );
      accessibleGroupIds = groups.map((group) => group.id);
    }

    const now = new Date();
    const { items, total, summary } = await taskQueryRepository.listTasks(
      query,
      accessibleGroupIds,
      now,
    );

    return {
      items: items.map((item) => mapTaskSummary(item, now)),
      summary,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getTaskById(taskId: string, ctx: TaskActorContext): Promise<TaskDetail> {
    const task = await taskQueryRepository.findTaskById(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    await assertGroupReadAccess(task.groupId, ctx);
    return mapTaskDetail(task);
  },

  async createTask(
    input: CreateTaskInput,
    ctx: TaskActorContext,
  ): Promise<TaskDetail> {
    const group = await assertStudentGroupAccess(input.groupId, ctx);
    const activeMemberIds = new Set(group.members.map((member) => member.id));
    const uniqueAssignees = [...new Set(input.assigneeMemberIds ?? [])];

    for (const memberId of uniqueAssignees) {
      if (!activeMemberIds.has(memberId)) {
        throw new BadRequestError(
          "All assignees must be active members of the project group",
        );
      }
    }

    const created = await taskMutationRepository.createTask(
      {
        groupId: input.groupId,
        title: input.title,
        description: input.description,
        reportingWeek: input.reportingWeek,
        deadline: new Date(input.deadline),
        priority: input.priority,
        assigneeMemberIds: uniqueAssignees,
      },
      ctx,
    );

    for (const memberId of uniqueAssignees) {
      const member = group.members.find((m) => m.id === memberId);
      if (member) {
        emitDomainEvent("task:assigned", {
          taskId: created.id,
          taskTitle: created.title,
          groupId: input.groupId,
          assigneeUserId: member.student.userId,
        });
      }
    }

    return mapTaskDetail(created);
  },

  async updateTask(
    taskId: string,
    input: UpdateTaskInput,
    ctx: TaskActorContext,
  ): Promise<TaskDetail> {
    const existing = await taskQueryRepository.findTaskForUpdate(taskId);
    if (!existing) {
      throw new NotFoundError("Task not found");
    }

    await assertStudentGroupAccess(existing.groupId, ctx);

    const oldValue: Record<string, unknown> = {};
    const newValue: Record<string, unknown> = {};
    const data: {
      title?: string;
      description?: string;
      reportingWeek?: number;
      deadline?: Date;
      priority?: TaskPriority;
      status?: TaskStatus;
    } = {};

    if (input.title !== undefined && input.title !== existing.title) {
      oldValue.title = existing.title;
      newValue.title = input.title;
      data.title = input.title;
    }
    if (
      input.description !== undefined &&
      input.description !== existing.description
    ) {
      oldValue.description = existing.description;
      newValue.description = input.description;
      data.description = input.description;
    }
    if (
      input.reportingWeek !== undefined &&
      input.reportingWeek !== existing.reportingWeek
    ) {
      oldValue.reportingWeek = existing.reportingWeek;
      newValue.reportingWeek = input.reportingWeek;
      data.reportingWeek = input.reportingWeek;
    }
    if (input.deadline !== undefined) {
      const nextDeadline = new Date(input.deadline);
      if (nextDeadline.getTime() !== existing.deadline.getTime()) {
        oldValue.deadline = existing.deadline.toISOString();
        newValue.deadline = nextDeadline.toISOString();
        data.deadline = nextDeadline;
      }
    }
    if (input.priority !== undefined && input.priority !== existing.priority) {
      oldValue.priority = existing.priority;
      newValue.priority = input.priority;
      data.priority = input.priority;
    }
    if (input.status !== undefined && input.status !== existing.status) {
      oldValue.status = existing.status;
      newValue.status = input.status;
      data.status = input.status;
    }

    if (Object.keys(data).length === 0) {
      const fullTask = await taskQueryRepository.findTaskById(taskId);
      if (!fullTask) {
        throw new NotFoundError("Task not found");
      }
      return mapTaskDetail(fullTask);
    }

    const updated = await taskMutationRepository.updateTask(
      taskId,
      existing.groupId,
      data,
      oldValue as Prisma.InputJsonValue,
      newValue as Prisma.InputJsonValue,
      ctx,
    );

    await notifyGroupAdvisors(
      existing.groupId,
      "Project task updated",
      `A project task was updated: ${updated.title}`,
    );
    return mapTaskDetail(updated);
  },

  async assignMember(
    taskId: string,
    input: AssignTaskInput,
    ctx: TaskActorContext,
  ): Promise<TaskDetail> {
    const task = await taskQueryRepository.findTaskById(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    const group = await assertStudentGroupAccess(task.groupId, ctx);
    const isActiveMember = group.members.some(
      (member) => member.id === input.groupMemberId,
    );
    if (!isActiveMember) {
      throw new BadRequestError(
        "Assignee must be an active member of this project group",
      );
    }

    const alreadyAssigned = task.assignments.some(
      (assignment) => assignment.groupMemberId === input.groupMemberId,
    );
    if (alreadyAssigned) {
      throw new ConflictError("Group member is already assigned to this task");
    }

    const updated = await taskMutationRepository.assignMember(
      taskId,
      task.groupId,
      input.groupMemberId,
      ctx,
    );

    const assignedMember = group.members.find(
      (member) => member.id === input.groupMemberId,
    );
    if (assignedMember) {
      emitDomainEvent("task:assigned", {
        taskId,
        taskTitle: updated.title,
        groupId: task.groupId,
        assigneeUserId: assignedMember.student.userId,
      });
    }

    await notifyGroupAdvisors(
      task.groupId,
      "Task assignment changed",
      `A member was assigned to task: ${updated.title}`,
    );
    return mapTaskDetail(updated);
  },

  async removeAssignment(
    taskId: string,
    assignmentId: string,
    ctx: TaskActorContext,
  ): Promise<TaskDetail> {
    const task = await taskQueryRepository.findTaskForUpdate(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    await assertStudentGroupAccess(task.groupId, ctx);

    const assignment = await taskQueryRepository.findAssignmentById(
      assignmentId,
      taskId,
    );
    if (!assignment) {
      throw new NotFoundError("Task assignment not found");
    }

    const updated = await taskMutationRepository.removeAssignment(
      taskId,
      task.groupId,
      assignmentId,
      assignment.groupMemberId,
      ctx,
    );

    await notifyGroupAdvisors(
      task.groupId,
      "Task assignment changed",
      `A member was removed from task: ${updated.title}`,
    );
    return mapTaskDetail(updated);
  },

  async addStudentProgress(
    taskId: string,
    input: StudentProgressInput,
    ctx: TaskActorContext,
  ): Promise<TaskDetail> {
    const task = await taskQueryRepository.findTaskForUpdate(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    await assertStudentGroupAccess(task.groupId, ctx);

    const updated = await taskMutationRepository.addProgressEntry(
      taskId,
      task.groupId,
      TaskProgressType.STUDENT_UPDATE,
      input.content,
      input.percentage,
      ctx,
    );

    return mapTaskDetail(updated);
  },

  async addAdvisorFeedback(
    taskId: string,
    input: AdvisorFeedbackInput,
    ctx: TaskActorContext,
  ): Promise<TaskDetail> {
    const task = await taskQueryRepository.findTaskForUpdate(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    await assertAdvisorGroupAccess(task.groupId, ctx);

    const updated = await taskMutationRepository.addProgressEntry(
      taskId,
      task.groupId,
      TaskProgressType.ADVISOR_FEEDBACK,
      input.content,
      undefined,
      ctx,
    );

    emitDomainEvent("task:feedback-added", {
      taskId,
      taskTitle: updated.title,
      groupId: task.groupId,
    });

    return mapTaskDetail(updated);
  },
};
