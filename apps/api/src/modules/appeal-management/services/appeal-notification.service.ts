import { NotificationType } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { notificationService } from "../../notification-management/index.js";

export interface AppealNotificationPayload {
  appealId: string;
  recipientId: string;
  eventKey: string;
  type: NotificationType;
  title: string;
  message: string;
  href?: string;
}

/**
 * Sends an appeal notification linked to the appeal while guaranteeing
 * duplicate delivery prevention via the unique (appealId, recipientId, eventKey) log.
 */
export async function sendAppealNotificationOnce(
  payload: AppealNotificationPayload,
): Promise<boolean> {
  try {
    await prisma.appealNotificationLog.create({
      data: {
        appealId: payload.appealId,
        recipientId: payload.recipientId,
        eventKey: payload.eventKey,
      },
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") {
      return false;
    }
    console.error("Appeal notification log error:", error);
    return false;
  }

  try {
    await notificationService.createNotification({
      recipientId: payload.recipientId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      metadata: {
        category: "APPEAL",
        entityId: payload.appealId,
        href: payload.href ?? "/dashboard/student/appeals",
        eventKey: payload.eventKey,
      },
    });
    return true;
  } catch (error) {
    console.error("Appeal notification dispatch failed:", error);
    await prisma.appealNotificationLog
      .deleteMany({
        where: {
          appealId: payload.appealId,
          recipientId: payload.recipientId,
          eventKey: payload.eventKey,
        },
      })
      .catch(() => {});
    return false;
  }
}
