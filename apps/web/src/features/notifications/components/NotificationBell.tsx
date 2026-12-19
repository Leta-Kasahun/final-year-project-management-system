"use client";

import { useState } from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Bell } from "lucide-react";
import { useAuthStore } from "@/stores";
import {
  useNotificationRealtimeStream,
  useUnreadNotificationCount,
} from "../hooks/useNotifications";
import { NotificationDrawer } from "./NotificationDrawer";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const enabled = isAuthenticated && Boolean(user);

  const { data: unreadCount = 0 } = useUnreadNotificationCount(enabled);
  useNotificationRealtimeStream(enabled);

  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger
        render={
          <button
            type="button"
            aria-label={
              unreadCount > 0
                ? `Open notifications (${unreadCount} unread)`
                : "Open notifications"
            }
            className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-none border border-transparent text-text-secondary transition-colors hover:border-border-default hover:bg-bg-muted hover:text-text-primary"
          >
            <Bell className="size-5" />
            {unreadCount > 0 ? (
              <span
                data-circular="true"
                className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white"
              >
                {badgeText}
              </span>
            ) : null}
          </button>
        }
      />

      <NotificationDrawer
        open={open}
        onClose={() => setOpen(false)}
        unreadCount={unreadCount}
      />
    </PopoverPrimitive.Root>
  );
}
