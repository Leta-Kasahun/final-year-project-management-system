import type { Notification } from "../../../generated/prisma/client.js";
import type {
  NotificationDto,
  NotificationMetadata,
} from "../types/notification.types.js";

export function toNotificationDto(row: Notification): NotificationDto {
  const metadata =
    row.metadata &&
    typeof row.metadata === "object" &&
    !Array.isArray(row.metadata)
      ? (row.metadata as NotificationMetadata)
      : null;

  return {
    id: row.id,
    recipientId: row.recipientId,
    title: row.title,
    message: row.message,
    type: row.type,
    deliveryStatus: row.deliveryStatus,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    deliveredAt: row.deliveredAt ? row.deliveredAt.toISOString() : null,
    metadata,
    createdAt: row.createdAt.toISOString(),
  };
}
