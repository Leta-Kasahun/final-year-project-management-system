import type {
  AnnouncementStatus,
  NotificationDeliveryStatus,
  NotificationType,
  Prisma,
  UserRole,
} from "../../../generated/prisma/client.js";

export interface NotificationMetadata {
  readonly href?: string;
  readonly category?: string;
  readonly entityId?: string;
  readonly actorName?: string;
  readonly taskId?: string;
  readonly deadline?: string;
}

export interface CreateNotificationInput {
  recipientId: string;
  title: string;
  message: string;
  type: NotificationType;
  scheduledFor?: Date;
  metadata?: Prisma.InputJsonValue;
}

export interface CreateManyNotificationsInput {
  recipientIds: readonly string[];
  title: string;
  message: string;
  type: NotificationType;
  scheduledFor?: Date;
  metadata?: Prisma.InputJsonValue;
}

export interface NotificationDto {
  readonly id: string;
  readonly recipientId: string;
  readonly title: string;
  readonly message: string;
  readonly type: NotificationType;
  readonly deliveryStatus: NotificationDeliveryStatus;
  readonly readAt: string | null;
  readonly deliveredAt: string | null;
  readonly metadata: NotificationMetadata | null;
  readonly createdAt: string;
}

export interface NotificationListResponse {
  readonly items: readonly NotificationDto[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  readonly unreadCount: number;
}

export interface CreateAnnouncementInput {
  authorId: string;
  title: string;
  content: string;
  targetRoles?: UserRole[];
  status?: AnnouncementStatus;
  expiresAt?: Date;
}
