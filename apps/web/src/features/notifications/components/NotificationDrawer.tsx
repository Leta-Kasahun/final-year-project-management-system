"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { BellOff, CheckCheck, Loader2 } from "lucide-react";
import { ErrorAlert } from "@/shared/components/ErrorAlert";
import { useAuthStore } from "@/stores";
import {
  useInfiniteNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from "../hooks/useNotifications";
import type { NotificationItem } from "../types/notification.types";
import { NotificationListItem } from "./NotificationListItem";

interface NotificationDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly unreadCount: number;
}

export function NotificationDrawer({
  open,
  onClose,
  unreadCount,
}: NotificationDrawerProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const unreadOnly = tab === "unread";

  const {
    data,
    isLoading,
    isError,
    error,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteNotifications({
    unreadOnly,
    enabled: open,
  });

  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  useEffect(() => {
    if (!open || !hasNextPage || isFetchingNextPage) return undefined;
    const sentinel = sentinelRef.current;
    const root = scrollContainerRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: "160px", threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const items = data?.pages.flatMap((page) => page.items) ?? [];

  const handleSelectItem = (item: NotificationItem) => {
    if (item.readAt === null) {
      markRead.mutate(item.id);
    }
    const href = item.metadata?.href;
    if (href && href.startsWith("/")) {
      onClose();
      router.push(href);
    }
  };

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align="end"
        side="bottom"
        sideOffset={8}
        className="z-50 outline-none"
      >
        <PopoverPrimitive.Popup className="flex max-h-[78vh] w-[calc(100vw-1rem)] flex-col border border-[#E2E8F0] bg-white text-sm text-[#0F172A] shadow-xl outline-none duration-150 sm:w-[400px] data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          <div className="shrink-0 border-b border-[#E2E8F0] px-4 pt-3.5 pb-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0F172A]">
                Notifications
              </h2>
              <button
                type="button"
                disabled={unreadCount === 0 || markAllRead.isPending}
                onClick={() => markAllRead.mutate()}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#3A5578] transition-colors hover:text-[#0F172A] disabled:cursor-default disabled:opacity-40"
              >
                <CheckCheck className="size-3.5" />
                Mark all read
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-2" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "all"}
                onClick={() => setTab("all")}
                className={`cursor-pointer border px-3 py-1 text-xs font-semibold transition-colors ${
                  tab === "all"
                    ? "border-[#3A5578] bg-[#3A5578] text-white"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                }`}
              >
                All
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "unread"}
                onClick={() => setTab("unread")}
                className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1 text-xs font-semibold transition-colors ${
                  tab === "unread"
                    ? "border-[#3A5578] bg-[#3A5578] text-white"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]"
                }`}
              >
                <span>Unread</span>
                {unreadCount > 0 ? (
                  <span>({unreadCount > 99 ? "99+" : unreadCount})</span>
                ) : null}
              </button>
            </div>
          </div>

          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto overscroll-contain"
          >
            {isError ? (
              <div className="p-3">
                <ErrorAlert error={error} />
              </div>
            ) : null}

            {isLoading ? (
              <div className="divide-y divide-[#E2E8F0]">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex items-start gap-3 px-4 py-3">
                    <div
                      data-circular="true"
                      className="size-11 shrink-0 animate-pulse rounded-full bg-[#F1F5F9]"
                    />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-3.5 w-3/4 animate-pulse bg-[#F1F5F9]" />
                      <div className="h-3 w-full animate-pulse bg-[#F1F5F9]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                <BellOff className="size-7 text-[#64748B]" />
                <p className="mt-3 text-sm font-semibold text-[#0F172A]">
                  {unreadOnly ? "No unread notifications" : "No notifications"}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {items.map((item) => (
                  <NotificationListItem
                    key={item.id}
                    item={item}
                    fallbackUser={user}
                    onSelect={handleSelectItem}
                  />
                ))}
              </div>
            )}

            <div
              ref={sentinelRef}
              className="flex min-h-6 items-center justify-center py-2.5"
            >
              {isFetchingNextPage ? (
                <Loader2 className="size-4 animate-spin text-[#64748B]" />
              ) : null}
            </div>
          </div>
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}
