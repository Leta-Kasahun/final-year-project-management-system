"use client";

import type { NotificationItem } from "../types/notification.types";
import {
  formatNotificationTime,
  getNotificationInitials,
  type UserNameLike,
} from "../utils/notification-helpers";

interface NotificationListItemProps {
  readonly item: NotificationItem;
  readonly fallbackUser?: UserNameLike | null;
  readonly onSelect: (item: NotificationItem) => void;
}

export function NotificationListItem({
  item,
  fallbackUser,
  onSelect,
}: NotificationListItemProps) {
  const unread = item.readAt === null;
  const initials = getNotificationInitials(
    item.metadata?.actorName,
    fallbackUser,
  );

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors ${
        unread
          ? "bg-[#F0F9FF] hover:bg-[#E0F2FE]/60"
          : "bg-white hover:bg-[#F8FAFC]"
      }`}
    >
      <span
        data-circular="true"
        className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          unread
            ? "bg-[#3A5578] text-white"
            : "bg-[#E2E8F0] text-[#334155]"
        }`}
      >
        {initials}
      </span>

      <div className="min-w-0 flex-1">
        <p
          className={`text-xs leading-snug text-[#0F172A] sm:text-[13px] ${
            unread ? "font-semibold" : "font-medium"
          }`}
        >
          {item.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#475569]">
          {item.message}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
        <span className="whitespace-nowrap text-[11px] text-[#64748B]">
          {formatNotificationTime(item.createdAt)}
        </span>
        {unread ? (
          <span
            data-circular="true"
            aria-label="Unread notification"
            className="size-2.5 rounded-full bg-[#48B5E8]"
          />
        ) : null}
      </div>
    </button>
  );
}
