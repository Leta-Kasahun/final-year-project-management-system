import type {
  NotificationType,
  UserRole,
  AnnouncementStatus,
} from "../../../generated/prisma/client.js";

export interface CreateNotificationInput {
  recipientId: string;
  title: string;
  message: string;
  type: NotificationType;
  scheduledFor?: Date;
}

export interface CreateAnnouncementInput {
  authorId: string;
  title: string;
  content: string;
  targetRoles?: UserRole[];
  status?: AnnouncementStatus;
  expiresAt?: Date;
}