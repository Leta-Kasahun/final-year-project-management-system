import type { Request, Response } from "express";
import { notificationService } from "../services/notification.service.js";

export const notificationController = {
  async getMyNotifications(req: Request, res: Response) {
    const user = req.user!;
    const unreadOnly = req.query.unreadOnly === "true";
    const limit = Number(req.query.limit ?? 20);
    const offset = Number(req.query.offset ?? 0);

    const notifications = await notificationService.getMyNotifications(
      user.id, unreadOnly, limit, offset
    );

    res.status(200).json({ success: true, data: notifications });
  },

  async getUnreadCount(req: Request, res: Response) {
    const user = req.user!;
    const count = await notificationService.getUnreadCount(user.id);
    res.status(200).json({ success: true, data: { count } });
  },

  async markAsRead(req: Request, res: Response) {
    const user = req.user!;
    const result = await notificationService.markAsRead(
      String(req.params.notificationId), user.id
    );
    res.status(200).json({ success: true, data: result });
  },

  async markAllAsRead(req: Request, res: Response) {
    const user = req.user!;
    const result = await notificationService.markAllAsRead(user.id);
    res.status(200).json({ success: true, data: result });
  },

  async getAnnouncements(req: Request, res: Response) {
    const user = req.user!;
    const announcements = await notificationService.getAnnouncements(user.role);
    res.status(200).json({ success: true, data: announcements });
  },

  async getMyAnnouncements(req: Request, res: Response) {
    const user = req.user!;
    const announcements = await notificationService.getMyAnnouncements(user.id);
    res.status(200).json({ success: true, data: announcements });
  },

  async createAnnouncement(req: Request, res: Response) {
    const user = req.user!;
    const announcement = await notificationService.createAnnouncement({
      authorId: user.id,
      title: req.body.title,
      content: req.body.content,
      targetRoles: req.body.targetRoles,
      ...(req.body.expiresAt ? { expiresAt: new Date(req.body.expiresAt) } : {}),
    });
    res.status(201).json({ success: true, data: announcement });
  },

  async publishAnnouncement(req: Request, res: Response) {
    const announcement = await notificationService.publishAnnouncement(
      String(req.params.announcementId)
    );
    res.status(200).json({ success: true, data: announcement });
  },
};
