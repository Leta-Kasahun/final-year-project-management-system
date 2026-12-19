"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { API_ENDPOINTS } from "@/constants";
import { useSseStream } from "@/hooks";
import { notificationService } from "../services/notification.service";
import type {
  NotificationPage,
  SseConnectedPayload,
  SseNewNotificationPayload,
  SseReadNotificationPayload,
} from "../types/notification.types";
import {
  markAllNotificationsReadInPages,
  markNotificationReadInPages,
  prependNotificationToPages,
} from "../utils/notification-helpers";

export const NOTIFICATION_QUERY_KEYS = {
  all: ["notifications"] as const,
  unreadCount: () => [...NOTIFICATION_QUERY_KEYS.all, "unread-count"] as const,
  list: (unreadOnly: boolean) =>
    [...NOTIFICATION_QUERY_KEYS.all, "list", { unreadOnly }] as const,
};

function parseSseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function useUnreadNotificationCount(enabled: boolean) {
  return useQuery({
    queryKey: NOTIFICATION_QUERY_KEYS.unreadCount(),
    queryFn: () => notificationService.getUnreadCount(),
    enabled,
    staleTime: 30_000,
  });
}

export function useInfiniteNotifications({
  unreadOnly,
  enabled,
}: {
  unreadOnly: boolean;
  enabled: boolean;
}) {
  return useInfiniteQuery({
    queryKey: NOTIFICATION_QUERY_KEYS.list(unreadOnly),
    queryFn: ({ pageParam }) =>
      notificationService.list({
        unreadOnly,
        limit: 15,
        ...(pageParam ? { cursor: pageParam } : {}),
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    enabled,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationService.markAsRead(notificationId),
    onSuccess: (result, notificationId) => {
      queryClient.setQueryData(
        NOTIFICATION_QUERY_KEYS.unreadCount(),
        result.unreadCount,
      );
      queryClient.setQueryData<InfiniteData<NotificationPage>>(
        NOTIFICATION_QUERY_KEYS.list(false),
        (prev) =>
          markNotificationReadInPages(
            prev,
            notificationId,
            result.unreadCount,
            false,
          ),
      );
      queryClient.setQueryData<InfiniteData<NotificationPage>>(
        NOTIFICATION_QUERY_KEYS.list(true),
        (prev) =>
          markNotificationReadInPages(
            prev,
            notificationId,
            result.unreadCount,
            true,
          ),
      );
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      queryClient.setQueryData(NOTIFICATION_QUERY_KEYS.unreadCount(), 0);
      queryClient.setQueryData<InfiniteData<NotificationPage>>(
        NOTIFICATION_QUERY_KEYS.list(false),
        (prev) => markAllNotificationsReadInPages(prev, false),
      );
      queryClient.setQueryData<InfiniteData<NotificationPage>>(
        NOTIFICATION_QUERY_KEYS.list(true),
        (prev) => markAllNotificationsReadInPages(prev, true),
      );
    },
  });
}

export function useNotificationRealtimeStream(enabled: boolean) {
  const queryClient = useQueryClient();

  useSseStream({
    path: API_ENDPOINTS.NOTIFICATIONS.STREAM,
    enabled,
    events: {
      connected: (raw) => {
        const data = parseSseJson<SseConnectedPayload>(raw);
        if (!data) return;
        queryClient.setQueryData(
          NOTIFICATION_QUERY_KEYS.unreadCount(),
          data.unreadCount,
        );
      },
      "notification:new": (raw) => {
        const data = parseSseJson<SseNewNotificationPayload>(raw);
        if (!data) return;
        queryClient.setQueryData(
          NOTIFICATION_QUERY_KEYS.unreadCount(),
          data.unreadCount,
        );
        queryClient.setQueryData<InfiniteData<NotificationPage>>(
          NOTIFICATION_QUERY_KEYS.list(false),
          (prev) =>
            prependNotificationToPages(
              prev,
              data.notification,
              data.unreadCount,
              false,
            ),
        );
        queryClient.setQueryData<InfiniteData<NotificationPage>>(
          NOTIFICATION_QUERY_KEYS.list(true),
          (prev) =>
            prependNotificationToPages(
              prev,
              data.notification,
              data.unreadCount,
              true,
            ),
        );
      },
      "notification:read": (raw) => {
        const data = parseSseJson<SseReadNotificationPayload>(raw);
        if (!data || !data.notificationId) return;
        const notificationId = data.notificationId;
        queryClient.setQueryData(
          NOTIFICATION_QUERY_KEYS.unreadCount(),
          data.unreadCount,
        );
        queryClient.setQueryData<InfiniteData<NotificationPage>>(
          NOTIFICATION_QUERY_KEYS.list(false),
          (prev) =>
            markNotificationReadInPages(
              prev,
              notificationId,
              data.unreadCount,
              false,
            ),
        );
        queryClient.setQueryData<InfiniteData<NotificationPage>>(
          NOTIFICATION_QUERY_KEYS.list(true),
          (prev) =>
            markNotificationReadInPages(
              prev,
              notificationId,
              data.unreadCount,
              true,
            ),
        );
      },
      "notification:read-all": () => {
        queryClient.setQueryData(NOTIFICATION_QUERY_KEYS.unreadCount(), 0);
        queryClient.setQueryData<InfiniteData<NotificationPage>>(
          NOTIFICATION_QUERY_KEYS.list(false),
          (prev) => markAllNotificationsReadInPages(prev, false),
        );
        queryClient.setQueryData<InfiniteData<NotificationPage>>(
          NOTIFICATION_QUERY_KEYS.list(true),
          (prev) => markAllNotificationsReadInPages(prev, true),
        );
      },
    },
  });
}
