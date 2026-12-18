import { prisma } from "../../../lib/prisma.js";

export async function deliverScheduledNotifications() {
  const now = new Date();

  const result = await prisma.notification.updateMany({
    where: {
      deliveryStatus: "PENDING",
      scheduledFor: {
        lte: now,
      },
    },
    data: {
      deliveryStatus: "DELIVERED",
      deliveredAt: now,
    },
  });

  console.log(
    `Scheduled notification delivery completed. Delivered: ${result.count}`,
  );

  return { delivered: result.count };
}
