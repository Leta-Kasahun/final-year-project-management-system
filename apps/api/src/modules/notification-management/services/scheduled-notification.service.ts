import { prisma } from "../../../lib/prisma.js";
import { sseBroker } from "../../../shared/index.js";
import { notificationRepository } from "../repository/notification.repository.js";
import { toNotificationDto } from "./notification.mapper.js";

export async function deliverScheduledNotifications() {
  const now = new Date();

  const due = await prisma.notification.findMany({
    where: {
      deliveryStatus: "PENDING",
      scheduledFor: { lte: now },
    },
    select: { id: true, recipientId: true },
  });

  if (due.length === 0) {
    return { delivered: 0 };
  }

  const dueIds = due.map((d) => d.id);
  const result = await prisma.notification.updateMany({
    where: {
      id: { in: dueIds },
      deliveryStatus: "PENDING",
    },
    data: {
      deliveryStatus: "DELIVERED",
      deliveredAt: now,
    },
  });

  const deliveredRows = await prisma.notification.findMany({
    where: { id: { in: dueIds }, deliveryStatus: "DELIVERED" },
  });
  const connectedIds = [
    ...new Set(
      deliveredRows
        .map((r) => r.recipientId)
        .filter((id) => sseBroker.getActiveConnectionCount(id) > 0),
    ),
  ];

  if (connectedIds.length > 0) {
    const unreadMap =
      await notificationRepository.countUnreadForUsers(connectedIds);
    for (const row of deliveredRows) {
      if (sseBroker.getActiveConnectionCount(row.recipientId) > 0) {
        sseBroker.emitToUser(row.recipientId, "notification:new", {
          notification: toNotificationDto(row),
          unreadCount: unreadMap.get(row.recipientId) ?? 1,
        });
      }
    }
  }

  return { delivered: result.count };
}
