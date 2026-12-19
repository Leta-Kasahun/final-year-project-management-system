import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib/apiClient";
import type { NotificationPage } from "../types/notification.types";

interface ApiEnvelope<T> {
  readonly success: boolean;
  readonly data: T;
}

export interface ListNotificationsParams {
  readonly unreadOnly?: boolean;
  readonly limit?: number;
  readonly cursor?: string;
}

export const notificationService = {
  async list(params: ListNotificationsParams = {}): Promise<NotificationPage> {
    const response = await apiClient.get<ApiEnvelope<NotificationPage>>(
      API_ENDPOINTS.NOTIFICATIONS.BASE,
      {
        params: {
          unreadOnly: params.unreadOnly ? "true" : "false",
          limit: params.limit ?? 15,
          ...(params.cursor ? { cursor: params.cursor } : {}),
        },
      },
    );
    return response.data.data;
  },

  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<ApiEnvelope<{ count: number }>>(
      API_ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT,
    );
    return response.data.data.count;
  },

  async markAsRead(
    notificationId: string,
  ): Promise<{ success: boolean; unreadCount: number }> {
    const response = await apiClient.patch<
      ApiEnvelope<{ success: boolean; unreadCount: number }>
    >(API_ENDPOINTS.NOTIFICATIONS.READ(notificationId));
    return response.data.data;
  },

  async markAllAsRead(): Promise<{ updatedCount: number; unreadCount: number }> {
    const response = await apiClient.patch<
      ApiEnvelope<{ updatedCount: number; unreadCount: number }>
    >(API_ENDPOINTS.NOTIFICATIONS.READ_ALL);
    return response.data.data;
  },
};
