import type { Prisma } from "../../../generated/prisma/client.js";

export const taskUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  studentId: true,
} satisfies Prisma.UserSelect;

export const taskActorSelect = {
  ...taskUserSelect,
  role: true,
} satisfies Prisma.UserSelect;

export const taskAssignmentSelect = {
  id: true,
  groupMemberId: true,
  assignedAt: true,
  groupMember: {
    select: {
      id: true,
      student: {
        select: {
          user: { select: taskUserSelect },
        },
      },
    },
  },
} satisfies Prisma.TaskAssignmentSelect;

export const taskSummarySelect = {
  id: true,
  groupId: true,
  title: true,
  description: true,
  reportingWeek: true,
  deadline: true,
  priority: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  group: {
    select: { id: true, name: true },
  },
  createdBy: {
    select: taskUserSelect,
  },
  assignments: {
    select: taskAssignmentSelect,
    orderBy: { assignedAt: "asc" },
  },
  progress: {
    select: { id: true, percentage: true },
    orderBy: { createdAt: "desc" },
  },
} satisfies Prisma.TaskSelect;

export const taskDetailSelect = {
  ...taskSummarySelect,
  progress: {
    select: {
      id: true,
      type: true,
      content: true,
      percentage: true,
      createdAt: true,
      author: { select: taskActorSelect },
    },
    orderBy: { createdAt: "desc" },
  },
  history: {
    select: {
      id: true,
      action: true,
      oldValue: true,
      newValue: true,
      createdAt: true,
      actor: { select: taskActorSelect },
    },
    orderBy: { createdAt: "desc" },
  },
} satisfies Prisma.TaskSelect;

export type TaskSummaryRecord = Prisma.TaskGetPayload<{
  select: typeof taskSummarySelect;
}>;

export type TaskDetailRecord = Prisma.TaskGetPayload<{
  select: typeof taskDetailSelect;
}>;
