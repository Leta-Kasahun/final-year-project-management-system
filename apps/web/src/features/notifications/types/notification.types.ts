export type NotificationType =
  | "TITLE_DECISION"
  | "PROPOSAL_DECISION"
  | "REVISION_REQUESTED"
  | "TASK_PLAN_SUBMITTED"
  | "TASK_PLAN_CHANGED"
  | "WEEKLY_REPORT_SUBMITTED"
  | "FINAL_GRADE_RELEASED"
  | "APPEAL_DECISION"
  | "DEADLINE_REMINDER"
  | "ANNOUNCEMENT";

export interface NotificationMetadata {
  readonly href?: string;
  readonly category?: string;
  readonly entityId?: string;
  readonly actorName?: string;
  readonly taskId?: string;
  readonly deadline?: string;
}

export interface NotificationItem {
  readonly id: string;
  readonly recipientId: string;
  readonly title: string;
  readonly message: string;
  readonly type: NotificationType;
  readonly deliveryStatus: "PENDING" | "DELIVERED" | "FAILED";
  readonly readAt: string | null;
  readonly deliveredAt: string | null;
  readonly metadata: NotificationMetadata | null;
  readonly createdAt: string;
}

export interface NotificationPage {
  readonly items: readonly NotificationItem[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  readonly unreadCount: number;
}

export interface SseConnectedPayload {
  readonly unreadCount: number;
}

export interface SseNewNotificationPayload {
  readonly notification: NotificationItem;
  readonly unreadCount: number;
}

export interface SseReadNotificationPayload {
  readonly notificationId?: string;
  readonly unreadCount: number;
}
