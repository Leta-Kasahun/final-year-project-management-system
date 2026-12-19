import { NotificationType, type UserRole } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import {
  BadRequestError,
  NotFoundError,
  sseBroker,
} from "../../../shared/index.js";
import { announcementRepository } from "../repository/announcement.repository.js";
import { notificationRepository } from "../repository/notification.repository.js";
import type {
  CreateAnnouncementInput,
  CreateManyNotificationsInput,
  CreateNotificationInput,
  NotificationListResponse,
} from "../types/notification.types.js";
import { toNotificationDto } from "./notification.mapper.js";

async function pushCreatedNotifications(
  rows: Awaited<ReturnType<typeof notificationRepository.createMany>>,
) {
  const delivered = rows.filter((r) => r.deliveryStatus === "DELIVERED");
  if (delivered.length === 0) return;

  const connectedRecipients = delivered
    .map((r) => r.recipientId)
    .filter((id) => sseBroker.getActiveConnectionCount(id) > 0);
  if (connectedRecipients.length === 0) return;

  const unreadMap =
    await notificationRepository.countUnreadForUsers(connectedRecipients);

  for (const row of delivered) {
    if (sseBroker.getActiveConnectionCount(row.recipientId) > 0) {
      sseBroker.emitToUser(row.recipientId, "notification:new", {
        notification: toNotificationDto(row),
        unreadCount: unreadMap.get(row.recipientId) ?? 1,
      });
    }
  }
}

export const notificationService = {
  async createNotification(input: CreateNotificationInput) {
    if (!input.title.trim() || !input.message.trim()) {
      throw new BadRequestError("Notification title and message are required");
    }

    const created = await notificationRepository.create(input);
    await pushCreatedNotifications([created]);
    return toNotificationDto(created);
  },

  async notifyUsers(input: CreateManyNotificationsInput) {
    if (!input.title.trim() || !input.message.trim()) {
      throw new BadRequestError("Notification title and message are required");
    }

    const created = await notificationRepository.createMany(input);
    await pushCreatedNotifications(created);
    return created.map(toNotificationDto);
  },

  async getMyNotifications(
    userId: string,
    options: { unreadOnly?: boolean; limit?: number; cursor?: string } = {},
  ): Promise<NotificationListResponse> {
    const [page, unreadCount] = await Promise.all([
      notificationRepository.findForRecipientCursor(userId, options),
      notificationRepository.countUnread(userId),
    ]);

    return {
      items: page.items.map(toNotificationDto),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
      unreadCount,
    };
  },

  async getUnreadCount(userId: string) {
    return notificationRepository.countUnread(userId);
  },

  async markAsRead(notificationId: string, userId: string) {
    const result = await notificationRepository.markAsRead(
      notificationId,
      userId,
    );

    if (result.count === 0) {
      throw new NotFoundError("Notification not found or already read");
    }

    const unreadCount = await notificationRepository.countUnread(userId);
    sseBroker.emitToUser(userId, "notification:read", {
      notificationId,
      unreadCount,
    });

    return { success: true, unreadCount };
  },

  async markAllAsRead(userId: string) {
    const result = await notificationRepository.markAllAsRead(userId);
    sseBroker.emitToUser(userId, "notification:read-all", { unreadCount: 0 });
    return { count: result.count, unreadCount: 0 };
  },

  async createAnnouncement(input: CreateAnnouncementInput) {
    if (!input.title.trim() || !input.content.trim()) {
      throw new BadRequestError("Announcement title and content are required");
    }

    return announcementRepository.create(input);
  },

  async publishAnnouncement(id: string) {
    const announcement = await announcementRepository.publish(id);

    try {
      const recipients = await prisma.user.findMany({
        where: {
          isActive: true,
          ...(announcement.targetRoles.length > 0
            ? { role: { in: announcement.targetRoles } }
            : {}),
        },
        select: { id: true },
      });

      await this.notifyUsers({
        recipientIds: recipients.map((r) => r.id),
        title: `Announcement: ${announcement.title}`,
        message: announcement.content,
        type: NotificationType.ANNOUNCEMENT,
        metadata: {
          category: "ANNOUNCEMENT",
          entityId: announcement.id,
        },
      });
    } catch (error) {
      console.error(
        "Announcement notifications could not be created:",
        error,
      );
    }

    return announcement;
  },

  async getAnnouncements(role: UserRole) {
    return announcementRepository.findPublishedForRole(role);
  },

  async getMyAnnouncements(authorId: string) {
    return announcementRepository.findByAuthor(authorId);
  },
};
