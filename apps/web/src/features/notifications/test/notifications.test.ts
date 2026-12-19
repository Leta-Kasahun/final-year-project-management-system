import type { InfiniteData } from "@tanstack/react-query";
import { describe, expect, test } from "vitest";
import type {
  NotificationItem,
  NotificationPage,
} from "../types/notification.types";
import {
  formatNotificationTime,
  getNotificationCategoryLabel,
  getNotificationInitials,
  markAllNotificationsReadInPages,
  markNotificationReadInPages,
  prependNotificationToPages,
} from "../utils/notification-helpers";

function makeItem(overrides: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id: "n-1",
    recipientId: "u-1",
    title: "Project proposal approved",
    message: "Your proposal has been approved.",
    type: "PROPOSAL_DECISION",
    deliveryStatus: "DELIVERED",
    readAt: null,
    deliveredAt: "2026-12-19T10:00:00.000Z",
    metadata: { category: "PROPOSAL", href: "/dashboard/proposals/my-proposal" },
    createdAt: "2026-12-19T10:00:00.000Z",
    ...overrides,
  };
}

function makeInfiniteData(
  items: readonly NotificationItem[],
  unreadCount = 1,
): InfiniteData<NotificationPage> {
  return {
    pages: [
      {
        items,
        nextCursor: null,
        hasMore: false,
        unreadCount,
      },
    ],
    pageParams: [undefined],
  };
}

describe("Notification helpers", () => {
  test("extracts first and last name initials for intended user avatar", () => {
    expect(getNotificationInitials("Robel Haile")).toBe("RH");
    expect(getNotificationInitials("Almaz Kebede Proposal")).toBe("AP");
    expect(
      getNotificationInitials(undefined, {
        firstName: "Leta",
        lastName: "Kasahun",
      }),
    ).toBe("LK");
  });

  test("maps category labels cleanly from metadata or type", () => {
    expect(
      getNotificationCategoryLabel("ANNOUNCEMENT", { category: "DEFENSE" }),
    ).toBe("Defense");
    expect(getNotificationCategoryLabel("FINAL_GRADE_RELEASED", null)).toBe(
      "Result",
    );
  });

  test("formats relative timestamps cleanly", () => {
    const now = new Date("2026-12-19T12:00:00.000Z");
    expect(formatNotificationTime("2026-12-19T11:59:45.000Z", now)).toBe(
      "Just now",
    );
    expect(formatNotificationTime("2026-12-19T11:45:00.000Z", now)).toBe(
      "15m ago",
    );
    expect(formatNotificationTime("2026-12-19T09:00:00.000Z", now)).toBe(
      "3h ago",
    );
    expect(formatNotificationTime("2026-12-17T12:00:00.000Z", now)).toBe(
      "2d ago",
    );
  });

  test("prepends new SSE notification and avoids duplicates", () => {
    const existing = makeItem({ id: "n-1" });
    const incoming = makeItem({ id: "n-2", title: "SRS document approved" });
    const initial = makeInfiniteData([existing], 1);

    const updated = prependNotificationToPages(initial, incoming, 2, false);
    expect(updated?.pages[0]?.items.map((i) => i.id)).toEqual(["n-2", "n-1"]);
    expect(updated?.pages[0]?.unreadCount).toBe(2);

    const deduped = prependNotificationToPages(updated, incoming, 2, false);
    expect(deduped?.pages[0]?.items).toHaveLength(2);
  });

  test("marks single notification read across all and unread-only caches", () => {
    const n1 = makeItem({ id: "n-1", readAt: null });
    const n2 = makeItem({ id: "n-2", readAt: null });
    const allCache = makeInfiniteData([n1, n2], 2);
    const unreadCache = makeInfiniteData([n1, n2], 2);

    const nextAll = markNotificationReadInPages(allCache, "n-1", 1, false);
    expect(nextAll?.pages[0]?.items[0]?.readAt).not.toBeNull();
    expect(nextAll?.pages[0]?.items[1]?.readAt).toBeNull();
    expect(nextAll?.pages[0]?.unreadCount).toBe(1);

    const nextUnread = markNotificationReadInPages(unreadCache, "n-1", 1, true);
    expect(nextUnread?.pages[0]?.items.map((i) => i.id)).toEqual(["n-2"]);
    expect(nextUnread?.pages[0]?.unreadCount).toBe(1);
  });

  test("marks all notifications read across caches", () => {
    const n1 = makeItem({ id: "n-1", readAt: null });
    const allCache = makeInfiniteData([n1], 1);
    const unreadCache = makeInfiniteData([n1], 1);

    const nextAll = markAllNotificationsReadInPages(allCache, false);
    expect(nextAll?.pages[0]?.items[0]?.readAt).not.toBeNull();
    expect(nextAll?.pages[0]?.unreadCount).toBe(0);

    const nextUnread = markAllNotificationsReadInPages(unreadCache, true);
    expect(nextUnread?.pages[0]?.items).toEqual([]);
    expect(nextUnread?.pages[0]?.unreadCount).toBe(0);
    expect(nextUnread?.pages[0]?.hasMore).toBe(false);
  });
});
