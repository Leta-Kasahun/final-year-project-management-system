import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { notificationController } from "../controllers/notification.controller.js";
import {
  announcementIdParamsSchema,
  createAnnouncementBodySchema,
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
} from "../schemas/notification.schema.js";

const router = Router();

router.use(authenticate, requireFirstLoginComplete);

router.get("/stream", notificationController.streamNotifications);
router.get(
  "/",
  validate({ query: listNotificationsQuerySchema }),
  notificationController.getMyNotifications,
);
router.get("/unread-count", notificationController.getUnreadCount);
router.patch("/read-all", notificationController.markAllAsRead);
router.patch(
  "/:notificationId/read",
  validate({ params: notificationIdParamsSchema }),
  notificationController.markAsRead,
);

router.get("/announcements", notificationController.getAnnouncements);

router.get(
  "/announcements/mine",
  authorize(UserRole.DEPARTMENT_HEAD, UserRole.SUPER_ADMIN),
  notificationController.getMyAnnouncements,
);
router.post(
  "/announcements",
  authorize(UserRole.DEPARTMENT_HEAD, UserRole.SUPER_ADMIN),
  validate({ body: createAnnouncementBodySchema }),
  notificationController.createAnnouncement,
);
router.patch(
  "/announcements/:announcementId/publish",
  authorize(UserRole.DEPARTMENT_HEAD, UserRole.SUPER_ADMIN),
  validate({ params: announcementIdParamsSchema }),
  notificationController.publishAnnouncement,
);

export default router;
