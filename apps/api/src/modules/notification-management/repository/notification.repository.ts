import { prisma } from "../../../lib/prisma.js";
import type { CreateNotificationInput } from "../types/notification.types.js";

export const notificationRepository = {
  async create(input: CreateNotificationInput) {
    const now = new Date();
    const scheduled = input.scheduledFor && input.scheduledFor > now;

    return prisma.notification.create({
      data: {
        recipientId: input.recipientId,
        title: input.title,
        message: input.message,
        type: input.type,
        scheduledFor: input.scheduledFor ?? null,
        deliveryStatus: scheduled ? "PENDING" : "DELIVERED",
        deliveredAt: scheduled ? null : now,
      },
    });
  },

  async findForRecipient(
    recipientId: string,
    unreadOnly = false,
    limit = 20,
    offset = 0,
  ) {
    return prisma.notification.findMany({
      where: {
        recipientId,
        ...(unreadOnly ? { readAt: null } : {}),
        deliveryStatus: "DELIVERED",
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    });
  },

  async countUnread(recipientId: string) {
    return prisma.notification.count({
      where: {
        recipientId,
        readAt: null,
        deliveryStatus: "DELIVERED",
      },
    });
  },

  async markAsRead(notificationId: string, recipientId: string) {
    return prisma.notification.updateMany({
      where: {
        id: notificationId,
        recipientId,
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  },

  async markAllAsRead(recipientId: string) {
    return prisma.notification.updateMany({
      where: {
        recipientId,
        readAt: null,
        deliveryStatus: "DELIVERED",
      },
      data: { readAt: new Date() },
    });
  },
};
