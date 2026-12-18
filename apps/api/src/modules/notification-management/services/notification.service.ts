import { prisma } from "../../../lib/prisma.js";
import { NotificationType } from "../../../generated/prisma/client.js";
import { notificationRepository } from "../repository/notification.repository.js";
import { announcementRepository } from "../repository/announcement.repository.js";
import type {
  CreateNotificationInput,
  CreateAnnouncementInput,
} from "../types/notification.types.js";
import type { UserRole } from "../../../generated/prisma/client.js";

export const notificationService = {
  async createNotification(input: CreateNotificationInput) {
    if (!input.title.trim() || !input.message.trim()) {
      throw new Error("Notification title and message are required.");
    }

    return notificationRepository.create(input);
  },

  async getMyNotifications(
    userId: string,
    unreadOnly = false,
    limit = 20,
    offset = 0,
  ) {
    return notificationRepository.findForRecipient(
      userId,
      unreadOnly,
      Math.min(Math.max(limit, 1), 100),
      Math.max(offset, 0),
    );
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
      throw new Error("Notification not found or already read.");
    }

    return { success: true };
  },

  async markAllAsRead(userId: string) {
    return notificationRepository.markAllAsRead(userId);
  },

  async createAnnouncement(input: CreateAnnouncementInput) {
    if (!input.title.trim() || !input.content.trim()) {
      throw new Error("Announcement title and content are required.");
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

      await Promise.allSettled(
        recipients.map((recipient) =>
          notificationService.createNotification({
            recipientId: recipient.id,
            title: `Announcement: ${announcement.title}`,
            message: announcement.content,
            type: NotificationType.ANNOUNCEMENT,
          }),
        ),
      );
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
