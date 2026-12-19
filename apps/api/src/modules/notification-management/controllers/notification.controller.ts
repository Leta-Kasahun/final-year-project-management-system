import type { Request, Response } from "express";
import {
  UnauthorizedError,
  asyncHandler,
  sseBroker,
} from "../../../shared/index.js";
import { listNotificationsQuerySchema } from "../schemas/notification.schema.js";
import { notificationService } from "../services/notification.service.js";

function requireUser(req: Request) {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}

export const notificationController = {
  streamNotifications: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    sseBroker.subscribe(user.id, res);
    const unreadCount = await notificationService.getUnreadCount(user.id);
    sseBroker.emitToUser(user.id, "connected", { unreadCount });
  }),

  getMyNotifications: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const query = listNotificationsQuerySchema.parse(req.query);
    const data = await notificationService.getMyNotifications(user.id, {
      unreadOnly: query.unreadOnly,
      limit: query.limit,
      ...(query.cursor ? { cursor: query.cursor } : {}),
    });

    res.status(200).json({ success: true, data });
  }),

  getUnreadCount: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const count = await notificationService.getUnreadCount(user.id);
    res.status(200).json({ success: true, data: { count } });
  }),

  markAsRead: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const result = await notificationService.markAsRead(
      String(req.params.notificationId),
      user.id,
    );
    res.status(200).json({ success: true, data: result });
  }),

  markAllAsRead: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const result = await notificationService.markAllAsRead(user.id);
    res.status(200).json({ success: true, data: result });
  }),

  getAnnouncements: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const announcements = await notificationService.getAnnouncements(user.role);
    res.status(200).json({ success: true, data: announcements });
  }),

  getMyAnnouncements: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const announcements = await notificationService.getMyAnnouncements(user.id);
    res.status(200).json({ success: true, data: announcements });
  }),

  createAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const user = requireUser(req);
    const announcement = await notificationService.createAnnouncement({
      authorId: user.id,
      title: req.body.title,
      content: req.body.content,
      ...(req.body.targetRoles ? { targetRoles: req.body.targetRoles } : {}),
      ...(req.body.status ? { status: req.body.status } : {}),
      ...(req.body.expiresAt ? { expiresAt: new Date(req.body.expiresAt) } : {}),
    });
    res.status(201).json({ success: true, data: announcement });
  }),

  publishAnnouncement: asyncHandler(async (req: Request, res: Response) => {
    const announcement = await notificationService.publishAnnouncement(
      String(req.params.announcementId),
    );
    res.status(200).json({ success: true, data: announcement });
  }),
};
