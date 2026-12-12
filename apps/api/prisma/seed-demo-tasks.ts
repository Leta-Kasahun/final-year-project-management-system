import {
  TaskPriority,
  TaskProgressType,
  TaskStatus,
  type PrismaClient,
} from "../src/generated/prisma/client.js";

export async function seedDemoTasks(prisma: PrismaClient) {
  const student1 = await prisma.user.findUnique({
    where: { username: "student1" },
    select: { id: true, studentProfile: { select: { id: true } } },
  });

  const advisor1 = await prisma.user.findUnique({
    where: { username: "advisor1" },
    select: { id: true },
  });

  if (!student1?.studentProfile || !advisor1) {
    return;
  }

  const membership = await prisma.groupMember.findFirst({
    where: { studentId: student1.studentProfile.id, leftAt: null },
    select: { id: true, groupId: true },
  });

  if (!membership) {
    return;
  }

  const existingCount = await prisma.task.count({
    where: { groupId: membership.groupId },
  });
  if (existingCount > 0) {
    return;
  }

  const now = new Date();
  const daysFromNow = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const task1 = await prisma.task.create({
    data: {
      groupId: membership.groupId,
      createdById: student1.id,
      title: "Finalize System Architecture & ER Diagram",
      description:
        "Document the layered backend architecture and validate all database entities.",
      reportingWeek: 1,
      deadline: daysFromNow(-2),
      priority: TaskPriority.HIGH,
      status: TaskStatus.COMPLETED,
      assignments: { create: { groupMemberId: membership.id } },
      progress: {
        create: [
          {
            authorId: student1.id,
            type: TaskProgressType.STUDENT_UPDATE,
            content: "Completed ER diagram and reviewed with team.",
            percentage: 100,
          },
          {
            authorId: advisor1.id,
            type: TaskProgressType.ADVISOR_FEEDBACK,
            content: "Clean schema design. Approved to proceed with API implementation.",
          },
        ],
      },
      history: {
        create: {
          actorId: student1.id,
          action: "TASK_CREATED",
          newValue: { status: TaskStatus.COMPLETED, reportingWeek: 1 },
        },
      },
    },
  });

  await prisma.task.create({
    data: {
      groupId: membership.groupId,
      createdById: student1.id,
      title: "Implement Task Planning REST Endpoints",
      description:
        "Build create, update, assignment, progress, and advisor feedback routes.",
      reportingWeek: 2,
      deadline: daysFromNow(4),
      priority: TaskPriority.HIGH,
      status: TaskStatus.IN_PROGRESS,
      assignments: { create: { groupMemberId: membership.id } },
      progress: {
        create: {
          authorId: student1.id,
          type: TaskProgressType.STUDENT_UPDATE,
          content: "Core CRUD endpoints implemented; unit tests in progress.",
          percentage: 65,
        },
      },
      history: {
        create: {
          actorId: student1.id,
          action: "TASK_CREATED",
          newValue: { status: TaskStatus.IN_PROGRESS, reportingWeek: 2 },
        },
      },
    },
  });

  await prisma.task.create({
    data: {
      groupId: membership.groupId,
      createdById: student1.id,
      title: "Prepare Week 2 Progress Demo Slides",
      description: "Summarize completed milestones and blockers for advisor review.",
      reportingWeek: 2,
      deadline: daysFromNow(-1),
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.NOT_STARTED,
      assignments: { create: { groupMemberId: membership.id } },
      history: {
        create: {
          actorId: student1.id,
          action: "TASK_CREATED",
          newValue: { status: TaskStatus.NOT_STARTED, reportingWeek: 2 },
        },
      },
    },
  });

  void task1;
  console.log("Seeded Module 6 demo tasks.");
}
