import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
} from "../../../middlewares/index.js";
import { notificationController } from "../controllers/notification.controller.js";

const router = Router();

router.use(authenticate, requireFirstLoginComplete);

// Personal notifications
router.get("/", notificationController.getMyNotifications);
router.get("/unread-count", notificationController.getUnreadCount);
router.patch("/:notificationId/read", notificationController.markAsRead);
router.patch("/read-all", notificationController.markAllAsRead);

// Published announcements
router.get("/announcements", notificationController.getAnnouncements);

// Department Head announcement management
router.get(
  "/announcements/mine",
  authorize(UserRole.DEPARTMENT_HEAD),
  notificationController.getMyAnnouncements
);
router.post(
  "/announcements",
  authorize(UserRole.DEPARTMENT_HEAD),
  notificationController.createAnnouncement
);
router.patch(
  "/announcements/:announcementId/publish",
  authorize(UserRole.DEPARTMENT_HEAD),
  notificationController.publishAnnouncement
);

export default router;
