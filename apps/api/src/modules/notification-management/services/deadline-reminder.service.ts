import { NotificationType } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { notificationService } from "./notification.service.js";

const REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000;
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

let running = false;

function formatDueDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export async function sendDeadlineReminders() {
  if (running) return { created: 0, skipped: true };

  running = true;

  try {
    const now = new Date();
    const windowEnd = new Date(now.getTime() + REMINDER_WINDOW_MS);
    const recentSince = new Date(now.getTime() - REMINDER_WINDOW_MS);

    const tasks = await prisma.task.findMany({
      where: {
        deadline: { gt: now, lte: windowEnd },
        status: { not: "COMPLETED" },
      },
      select: {
        id: true,
        title: true,
        deadline: true,
        assignments: {
          select: {
            groupMember: {
              select: {
                leftAt: true,
                student: { select: { userId: true } },
              },
            },
          },
        },
        group: {
          select: {
            advisorAssignments: {
              where: { endedAt: null },
              select: { advisor: { select: { userId: true } } },
            },
          },
        },
      },
    });

    let created = 0;

    for (const task of tasks) {
      const studentIds = task.assignments
        .filter((assignment) => assignment.groupMember.leftAt === null)
        .map((assignment) => assignment.groupMember.student.userId);

      const advisorIds = task.group.advisorAssignments.map(
        (assignment) => assignment.advisor.userId,
      );

      const recipients = [...new Set([...studentIds, ...advisorIds])];
      if (recipients.length === 0) continue;

      const existing = await prisma.notification.findMany({
        where: {
          recipientId: { in: recipients },
          type: NotificationType.DEADLINE_REMINDER,
          createdAt: { gte: recentSince },
        },
        select: { recipientId: true, metadata: true },
      });

      const pendingRecipients = recipients.filter((recipientId) => {
        const alreadySent = existing.some((notification) => {
          const metadata = notification.metadata;
          return (
            notification.recipientId === recipientId &&
            metadata !== null &&
            typeof metadata === "object" &&
            !Array.isArray(metadata) &&
            metadata.taskId === task.id &&
            metadata.deadline === task.deadline.toISOString()
          );
        });
        return !alreadySent;
      });

      if (pendingRecipients.length === 0) continue;

      await notificationService.notifyUsers({
        recipientIds: pendingRecipients,
        title: "Upcoming Task Deadline",
        message: `Task "${task.title}" is due on ${formatDueDate(task.deadline)}.`,
        type: NotificationType.DEADLINE_REMINDER,
        metadata: {
          category: "TASK",
          entityId: task.id,
          taskId: task.id,
          deadline: task.deadline.toISOString(),
          href: "/dashboard/tasks",
        },
      });

      created += pendingRecipients.length;
    }

    return { created, skipped: false };
  } finally {
    running = false;
  }
}

export function startDeadlineReminderScheduler() {
  const run = () => {
    void sendDeadlineReminders().catch((error) => {
      console.error("Deadline reminder job failed:", error);
    });
  };

  run();
  const timer = setInterval(run, CHECK_INTERVAL_MS);
  return () => clearInterval(timer);
}
