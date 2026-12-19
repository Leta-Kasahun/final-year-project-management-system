import { EventEmitter } from "node:events";
import type { Response } from "express";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  NotificationDeliveryStatus,
  NotificationType,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import {
  BadRequestError,
  NotFoundError,
  emitDomainEvent,
  onDomainEvent,
  sseBroker,
} from "../../../shared/index.js";
import { registerNotificationEventHandlers } from "../handlers/index.js";
import { notificationRepository } from "../repository/notification.repository.js";
import {
  createAnnouncementBodySchema,
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
} from "../schemas/notification.schema.js";
import { notificationService } from "../services/notification.service.js";

function createMockSseResponse() {
  const emitter = new EventEmitter();
  const headers = new Map<string, string>();
  const chunks: string[] = [];

  const res = Object.assign(emitter, {
    writableEnded: false,
    setHeader(key: string, value: string) {
      headers.set(key, value);
    },
    flushHeaders: vi.fn(),
    write: vi.fn((chunk: string) => {
      chunks.push(chunk);
      return true;
    }),
  });

  return {
    res: res as unknown as Response,
    emitter,
    headers,
    chunks,
  };
}

function makeNotificationRow(overrides: Record<string, unknown> = {}) {
  const now = new Date("2026-12-19T10:00:00.000Z");
  return {
    id: "11111111-1111-4111-8111-111111111111",
    recipientId: "22222222-2222-4222-8222-222222222222",
    title: "Project proposal approved",
    message: "Your proposal has been approved.",
    type: NotificationType.PROPOSAL_DECISION,
    deliveryStatus: NotificationDeliveryStatus.DELIVERED,
    scheduledFor: null,
    deliveredAt: now,
    readAt: null,
    metadata: { category: "PROPOSAL", href: "/dashboard/proposals/my-proposal" },
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("Notification schemas", () => {
  test("parses cursor pagination query defaults and booleans", () => {
    const parsed = listNotificationsQuerySchema.parse({
      unreadOnly: "true",
      limit: "20",
      cursor: "11111111-1111-4111-8111-111111111111",
    });
    expect(parsed.unreadOnly).toBe(true);
    expect(parsed.limit).toBe(20);
    expect(parsed.cursor).toBe("11111111-1111-4111-8111-111111111111");

    const defaults = listNotificationsQuerySchema.parse({});
    expect(defaults.unreadOnly).toBe(false);
    expect(defaults.limit).toBe(15);
  });

  test("rejects invalid notificationId and empty announcement title", () => {
    expect(() =>
      notificationIdParamsSchema.parse({ notificationId: "not-a-uuid" }),
    ).toThrow();
    expect(() =>
      createAnnouncementBodySchema.parse({ title: " ", content: "Valid" }),
    ).toThrow();
  });
});

describe("SseBroker", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test("subscribes, sets SSE headers, emits frames, and cleans up on close", () => {
    const { res, emitter, headers, chunks } = createMockSseResponse();
    const userId = "sse-user-1";

    const cleanup = sseBroker.subscribe(userId, res);
    expect(headers.get("Content-Type")).toBe("text/event-stream");
    expect(sseBroker.getActiveConnectionCount(userId)).toBe(1);

    sseBroker.emitToUser(userId, "notification:new", { unreadCount: 3 });
    expect(chunks[0]).toBe(
      'event: notification:new\ndata: {"unreadCount":3}\n\n',
    );

    emitter.emit("close");
    expect(sseBroker.getActiveConnectionCount(userId)).toBe(0);
    cleanup();
  });

  test("emitToUsers only emits once per unique connected user", () => {
    const clientA = createMockSseResponse();
    const cleanup = sseBroker.subscribe("sse-user-2", clientA.res);

    sseBroker.emitToUsers(
      ["sse-user-2", "sse-user-2", "disconnected-user"],
      "notification:read-all",
      (id) => ({ userId: id, unreadCount: 0 }),
    );

    expect(clientA.chunks).toHaveLength(1);
    cleanup();
  });
});

describe("NotificationService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("createNotification validates title/message and pushes SSE event", async () => {
    await expect(
      notificationService.createNotification({
        recipientId: "22222222-2222-4222-8222-222222222222",
        title: " ",
        message: "Body",
        type: NotificationType.ANNOUNCEMENT,
      }),
    ).rejects.toThrow(BadRequestError);

    const row = makeNotificationRow();
    const { res, chunks } = createMockSseResponse();
    const cleanup = sseBroker.subscribe(row.recipientId, res);

    vi.spyOn(notificationRepository, "create").mockResolvedValueOnce(
      row as never,
    );
    vi.spyOn(
      notificationRepository,
      "countUnreadForUsers",
    ).mockResolvedValueOnce(new Map([[row.recipientId, 4]]));

    const dto = await notificationService.createNotification({
      recipientId: row.recipientId,
      title: row.title,
      message: row.message,
      type: row.type,
      metadata: row.metadata,
    });

    expect(dto.id).toBe(row.id);
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toContain("event: notification:new");
    expect(chunks[0]).toContain('"unreadCount":4');
    cleanup();
  });

  test("getMyNotifications returns cursor page and unread count", async () => {
    const row = makeNotificationRow();
    vi.spyOn(
      notificationRepository,
      "findForRecipientCursor",
    ).mockResolvedValueOnce({
      items: [row as never],
      nextCursor: "next-cursor-id",
      hasMore: true,
    });
    vi.spyOn(notificationRepository, "countUnread").mockResolvedValueOnce(5);

    const result = await notificationService.getMyNotifications(
      row.recipientId,
      { unreadOnly: true, limit: 1 },
    );

    expect(result.items).toHaveLength(1);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBe("next-cursor-id");
    expect(result.unreadCount).toBe(5);
  });

  test("markAsRead throws NotFoundError when no row updated and emits SSE when updated", async () => {
    vi.spyOn(notificationRepository, "markAsRead").mockResolvedValueOnce({
      count: 0,
    } as never);

    await expect(
      notificationService.markAsRead("id-1", "user-1"),
    ).rejects.toThrow(NotFoundError);

    const { res, chunks } = createMockSseResponse();
    const cleanup = sseBroker.subscribe("user-1", res);

    vi.spyOn(notificationRepository, "markAsRead").mockResolvedValueOnce({
      count: 1,
    } as never);
    vi.spyOn(notificationRepository, "countUnread").mockResolvedValueOnce(2);

    const result = await notificationService.markAsRead("id-1", "user-1");
    expect(result).toEqual({ success: true, unreadCount: 2 });
    expect(chunks[0]).toContain("event: notification:read");
    cleanup();
  });
});

describe("Domain events and notification handlers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("registers handlers once and delivers notifications for proposal:reviewed", async () => {
    registerNotificationEventHandlers();
    registerNotificationEventHandlers();

    vi.spyOn(prisma.groupMember, "findMany").mockResolvedValueOnce([
      { student: { userId: "stu-1" } },
      { student: { userId: "stu-2" } },
    ] as never);

    const notifySpy = vi
      .spyOn(notificationService, "notifyUsers")
      .mockResolvedValueOnce([]);

    emitDomainEvent("proposal:reviewed", {
      proposalId: "prop-1",
      groupId: "grp-1",
      studentId: "stu-1",
      decision: "REQUEST_REVISION",
    });

    await new Promise((resolve) => setTimeout(resolve, 25));

    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientIds: ["stu-1", "stu-2"],
        type: NotificationType.REVISION_REQUESTED,
        title: "Proposal revision requested",
      }),
    );
  });

  test("isolates failing listener errors without throwing to caller", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const unsubscribe = onDomainEvent("task:assigned", async () => {
      throw new Error("boom");
    });

    expect(() =>
      emitDomainEvent("task:assigned", {
        taskId: "t1",
        taskTitle: "Design DB",
        groupId: "g1",
        assigneeUserId: "u1",
      }),
    ).not.toThrow();

    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(errorSpy).toHaveBeenCalled();
    unsubscribe();
  });
});
