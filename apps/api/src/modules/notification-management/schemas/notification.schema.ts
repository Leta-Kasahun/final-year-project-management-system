import { z } from "zod";
import { AnnouncementStatus, UserRole } from "../../../generated/prisma/client.js";

export const listNotificationsQuerySchema = z.object({
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  limit: z.coerce.number().int().min(1).max(50).default(15),
  cursor: z.string().uuid("Invalid cursor ID").optional(),
});

export const notificationIdParamsSchema = z.object({
  notificationId: z.string().uuid("Invalid notification ID"),
});

export const announcementIdParamsSchema = z.object({
  announcementId: z.string().uuid("Invalid announcement ID"),
});

export const createAnnouncementBodySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  content: z.string().trim().min(1, "Content is required").max(5000),
  targetRoles: z.array(z.nativeEnum(UserRole)).optional(),
  status: z.nativeEnum(AnnouncementStatus).optional(),
  expiresAt: z.string().datetime({ offset: true }).optional(),
});
