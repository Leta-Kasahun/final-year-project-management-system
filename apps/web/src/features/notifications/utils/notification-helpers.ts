import type { InfiniteData } from "@tanstack/react-query";
import type {
  NotificationItem,
  NotificationMetadata,
  NotificationPage,
  NotificationType,
} from "../types/notification.types";

const CATEGORY_LABELS: Record<string, string> = {
  GROUP: "Group",
  TITLE: "Title",
  PROPOSAL: "Proposal",
  WORKSPACE: "Workspace",
  TASK: "Task",
  DEFENSE: "Defense",
  RESULT: "Result",
};

const TYPE_LABELS: Record<NotificationType, string> = {
  TITLE_DECISION: "Title",
  PROPOSAL_DECISION: "Proposal",
  REVISION_REQUESTED: "Revision",
  TASK_PLAN_SUBMITTED: "Task",
  TASK_PLAN_CHANGED: "Task",
  WEEKLY_REPORT_SUBMITTED: "Report",
  FINAL_GRADE_RELEASED: "Result",
  APPEAL_DECISION: "Appeal",
  DEADLINE_REMINDER: "Reminder",
  ANNOUNCEMENT: "Update",
};

export function getNotificationCategoryLabel(
  type: NotificationType,
  metadata?: NotificationMetadata | null,
): string {
  const categoryKey = metadata?.category?.toUpperCase();
  if (categoryKey && CATEGORY_LABELS[categoryKey]) {
    return CATEGORY_LABELS[categoryKey];
  }
  return TYPE_LABELS[type] ?? "Update";
}

export interface UserNameLike {
  readonly firstName?: string | null;
  readonly lastName?: string | null;
}

export function getNotificationInitials(
  actorName?: string | null,
  fallbackUser?: UserNameLike | null,
): string {
  const actor = actorName?.trim();
  if (actor) {
    const parts = actor.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const first = parts[0]?.charAt(0).toUpperCase() ?? "";
      const last = parts[parts.length - 1]?.charAt(0).toUpperCase() ?? "";
      return `${first}${last}` || "U";
    }
    return parts[0]?.charAt(0).toUpperCase() || "U";
  }

  const first = fallbackUser?.firstName?.trim().charAt(0).toUpperCase() ?? "";
  const last = fallbackUser?.lastName?.trim().charAt(0).toUpperCase() ?? "";
  return `${first}${last}` || "U";
}

export function formatNotificationTime(
  isoDate: string,
  now: Date = new Date(),
): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.max(
    0,
    Math.floor((now.getTime() - date.getTime()) / 1000),
  );
  if (diffSeconds < 60) return "Just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function prependNotificationToPages(
  data: InfiniteData<NotificationPage> | undefined,
  notification: NotificationItem,
  unreadCount: number,
  unreadOnly: boolean,
): InfiniteData<NotificationPage> | undefined {
  if (!data || data.pages.length === 0) return data;

  const alreadyExists = data.pages.some((page) =>
    page.items.some((item) => item.id === notification.id),
  );
  if (alreadyExists) {
    return {
      ...data,
      pages: data.pages.map((page, index) =>
        index === 0 ? { ...page, unreadCount } : page,
      ),
    };
  }

  if (unreadOnly && notification.readAt !== null) {
    return data;
  }

  const firstPage = data.pages[0]!;
  return {
    ...data,
    pages: [
      {
        ...firstPage,
        items: [notification, ...firstPage.items],
        unreadCount,
      },
      ...data.pages.slice(1),
    ],
  };
}

export function markNotificationReadInPages(
  data: InfiniteData<NotificationPage> | undefined,
  notificationId: string,
  unreadCount: number,
  unreadOnly: boolean,
): InfiniteData<NotificationPage> | undefined {
  if (!data) return data;
  const readTimestamp = new Date().toISOString();

  return {
    ...data,
    pages: data.pages.map((page, index) => {
      const nextItems = unreadOnly
        ? page.items.filter((item) => item.id !== notificationId)
        : page.items.map((item) =>
            item.id === notificationId && item.readAt === null
              ? { ...item, readAt: readTimestamp }
              : item,
          );
      return {
        ...page,
        items: nextItems,
        ...(index === 0 ? { unreadCount } : {}),
      };
    }),
  };
}

export function markAllNotificationsReadInPages(
  data: InfiniteData<NotificationPage> | undefined,
  unreadOnly: boolean,
): InfiniteData<NotificationPage> | undefined {
  if (!data) return data;
  const readTimestamp = new Date().toISOString();

  return {
    ...data,
    pages: data.pages.map((page, index) => ({
      ...page,
      items: unreadOnly
        ? []
        : page.items.map((item) =>
            item.readAt === null ? { ...item, readAt: readTimestamp } : item,
          ),
      ...(index === 0 ? { unreadCount: 0 } : {}),
      ...(unreadOnly ? { hasMore: false, nextCursor: null } : {}),
    })),
  };
}
