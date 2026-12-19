import { prisma } from "../../../lib/prisma.js";
import type {
  CreateManyNotificationsInput,
  CreateNotificationInput,
} from "../types/notification.types.js";

export const notificationRepository = {
  async create(input: CreateNotificationInput) {
    const now = new Date();
    const scheduled = Boolean(input.scheduledFor && input.scheduledFor > now);

    return prisma.notification.create({
      data: {
        recipientId: input.recipientId,
        title: input.title,
        message: input.message,
        type: input.type,
        scheduledFor: input.scheduledFor ?? null,
        deliveryStatus: scheduled ? "PENDING" : "DELIVERED",
        deliveredAt: scheduled ? null : now,
        ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
      },
    });
  },

  async createMany(input: CreateManyNotificationsInput) {
    const uniqueRecipients = [...new Set(input.recipientIds)];
    if (uniqueRecipients.length === 0) return [];

    const now = new Date();
    const scheduled = Boolean(input.scheduledFor && input.scheduledFor > now);

    return prisma.notification.createManyAndReturn({
      data: uniqueRecipients.map((recipientId) => ({
        recipientId,
        title: input.title,
        message: input.message,
        type: input.type,
        scheduledFor: input.scheduledFor ?? null,
        deliveryStatus: scheduled ? "PENDING" : "DELIVERED",
        deliveredAt: scheduled ? null : now,
        ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
      })),
    });
  },

  async findForRecipientCursor(
    recipientId: string,
    options: { unreadOnly?: boolean; limit?: number; cursor?: string },
  ) {
    const limit = Math.min(Math.max(options.limit ?? 15, 1), 50);

    const rows = await prisma.notification.findMany({
      where: {
        recipientId,
        ...(options.unreadOnly ? { readAt: null } : {}),
        deliveryStatus: "DELIVERED",
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(options.cursor
        ? {
            cursor: { id: options.cursor },
            skip: 1,
          }
        : {}),
    });

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? (items.at(-1)?.id ?? null) : null;

    return { items, nextCursor, hasMore };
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

  async countUnreadForUsers(recipientIds: readonly string[]) {
    if (recipientIds.length === 0) return new Map<string, number>();

    const grouped = await prisma.notification.groupBy({
      by: ["recipientId"],
      where: {
        recipientId: { in: [...recipientIds] },
        readAt: null,
        deliveryStatus: "DELIVERED",
      },
      _count: { _all: true },
    });

    return new Map(grouped.map((g) => [g.recipientId, g._count._all]));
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
