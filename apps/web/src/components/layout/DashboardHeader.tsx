"use client";

import { Menu } from "lucide-react";
import { Breadcrumbs, type BreadcrumbItem } from "@/shared/components";
import { useUiStore } from "@/stores";
import { NotificationBell } from "@/features/notifications";
import { UserMenu } from "./UserMenu";

interface DashboardHeaderProps {
  breadcrumbs?: BreadcrumbItem[];
  onLogout?: () => void;
}

export function DashboardHeader({
  breadcrumbs,
  onLogout,
}: DashboardHeaderProps) {
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 text-[#0F172A] lg:h-16 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Open navigation menu"
          className="inline-flex size-9 shrink-0 items-center justify-center text-[#334155] hover:bg-[#F0F9FF] hover:text-[#0F172A] transition-colors cursor-pointer lg:hidden"
        >
          <Menu className="size-5" />
        </button>

        <Breadcrumbs
          className="min-w-0 whitespace-nowrap"
          {...(breadcrumbs ? { items: breadcrumbs } : {})}
        />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <NotificationBell />
        <UserMenu {...(onLogout ? { onLogout } : {})} />
      </div>
    </header>
  );
}
