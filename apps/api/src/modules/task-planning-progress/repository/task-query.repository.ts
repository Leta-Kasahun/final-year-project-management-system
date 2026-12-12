import {
  TaskStatus,
  UserRole,
  type Prisma,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import type { ListTasksInput } from "../schemas/index.js";
import {
  taskDetailSelect,
  taskSummarySelect,
  taskUserSelect,
} from "./task.selects.js";

export const taskQueryRepository = {
  findGroupAccessContext(groupId: string) {
    return prisma.projectGroup.findUnique({
      where: { id: groupId },
      select: {
        id: true,
        name: true,
        isActive: true,
        members: {
          where: { leftAt: null },
          select: {
            id: true,
            student: { select: { userId: true } },
          },
        },
        advisorAssignments: {
          where: { endedAt: null },
          select: {
            id: true,
            advisor: { select: { userId: true } },
          },
        },
      },
    });
  },

  findAccessibleGroups(actorId: string, actorRole: UserRole) {
    const where: Prisma.ProjectGroupWhereInput = { isActive: true };

    if (actorRole === UserRole.STUDENT) {
      where.members = {
        some: { leftAt: null, student: { userId: actorId } },
      };
    } else if (actorRole === UserRole.ADVISOR) {
      where.advisorAssignments = {
        some: { endedAt: null, advisor: { userId: actorId } },
      };
    }

    return prisma.projectGroup.findMany({
      where,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        academicCycle: { select: { name: true } },
        members: {
          where: { leftAt: null },
          orderBy: [{ isLeader: "desc" }, { joinedAt: "asc" }],
          select: {
            id: true,
            isLeader: true,
            student: { select: { user: { select: taskUserSelect } } },
          },
        },
      },
    });
  },

  findTaskById(taskId: string) {
    return prisma.task.findUnique({
      where: { id: taskId },
      select: taskDetailSelect,
    });
  },

  findTaskForUpdate(taskId: string) {
    return prisma.task.findUnique({
      where: { id: taskId },
      select: {
        id: true,
        groupId: true,
        title: true,
        description: true,
        reportingWeek: true,
        deadline: true,
        priority: true,
        status: true,
      },
    });
  },

  findAssignmentById(assignmentId: string, taskId: string) {
    return prisma.taskAssignment.findFirst({
      where: { id: assignmentId, taskId },
      select: {
        id: true,
        groupMemberId: true,
        groupMember: {
          select: {
            student: { select: { user: { select: taskUserSelect } } },
          },
        },
      },
    });
  },

  async listTasks(
    query: ListTasksInput,
    accessibleGroupIds: string[] | null,
    now: Date,
  ) {
    const baseWhere: Prisma.TaskWhereInput = {};
    if (accessibleGroupIds !== null) {
      baseWhere.groupId = { in: accessibleGroupIds };
    }
    if (query.groupId) {
      baseWhere.groupId = query.groupId;
    }

    const where: Prisma.TaskWhereInput = { ...baseWhere };
    if (query.reportingWeek !== undefined) {
      where.reportingWeek = query.reportingWeek;
    }
    if (query.priority) {
      where.priority = query.priority;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.assignedStudentId) {
      where.assignments = {
        some: { groupMember: { student: { userId: query.assignedStudentId } } },
      };
    }
    if (query.overdue === "true") {
      where.status = { not: TaskStatus.COMPLETED };
      where.deadline = { lt: now };
    } else if (query.overdue === "false") {
      where.OR = [
        { status: TaskStatus.COMPLETED },
        { deadline: { gte: now } },
      ];
    }
    if (query.search) {
      where.AND = [
        {
          OR: [
            { title: { contains: query.search, mode: "insensitive" } },
            { description: { contains: query.search, mode: "insensitive" } },
          ],
        },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [items, total, summaryTotal, upcoming, completed, overdue] =
      await Promise.all([
        prisma.task.findMany({
          where,
          select: taskSummarySelect,
          orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
          skip,
          take: query.limit,
        }),
        prisma.task.count({ where }),
        prisma.task.count({ where: baseWhere }),
        prisma.task.count({
          where: {
            ...baseWhere,
            status: { not: TaskStatus.COMPLETED },
            deadline: { gte: now },
          },
        }),
        prisma.task.count({
          where: { ...baseWhere, status: TaskStatus.COMPLETED },
        }),
        prisma.task.count({
          where: {
            ...baseWhere,
            status: { not: TaskStatus.COMPLETED },
            deadline: { lt: now },
          },
        }),
      ]);

    return {
      items,
      total,
      summary: { total: summaryTotal, upcoming, completed, overdue },
    };
  },
};
