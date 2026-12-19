import { app } from "./app.js";
import { appConfig } from "./config/index.js";
import { startDeadlineReminderScheduler } from "./modules/notification-management/services/deadline-reminder.service.js";
import { deliverScheduledNotifications } from "./modules/notification-management/services/scheduled-notification.service.js";
import { registerNotificationEventHandlers } from "./modules/notification-management/index.js";

registerNotificationEventHandlers();

let stopDeadlineReminderScheduler: (() => void) | undefined;
let scheduledNotificationTimer: ReturnType<typeof setInterval> | undefined;

const server = app.listen(appConfig.port, () => {
  console.log(`API server running on port ${appConfig.port} (${appConfig.env})`);

  stopDeadlineReminderScheduler = startDeadlineReminderScheduler();

  const runScheduledNotifications = () => {
    void deliverScheduledNotifications().catch((error) => {
      console.error("Scheduled notification delivery failed:", error);
    });
  };

  runScheduledNotifications();
  scheduledNotificationTimer = setInterval(runScheduledNotifications, 60 * 60 * 1000);

  console.log("Scheduled notification processor started.");
});

const shutdown = (signal: string) => {
  console.log(`Received ${signal}, shutting down gracefully...`);

  stopDeadlineReminderScheduler?.();

  if (scheduledNotificationTimer) {
    clearInterval(scheduledNotificationTimer);
  }

  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
