"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { DASHBOARD_NAV_ITEMS } from "@/constants";
import { cn } from "@/lib";
import { useAuthStore, useUiStore } from "@/stores";

interface DashboardSidebarProps {
  onLogout?: () => void;
}

export function DashboardSidebar({ onLogout }: DashboardSidebarProps) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const { sidebarOpen, setSidebarOpen, toggleSidebar, setActivePath } =
    useUiStore();

  useEffect(() => {
    if (pathname) {
      setActivePath(pathname);
    }
  }, [pathname, setActivePath]);

  const visibleItems = DASHBOARD_NAV_ITEMS.filter(
    (item) =>
      item.requiresCompletedLogin
        ? Boolean(
            user?.firstLoginCompleted &&
              !user.mustChangePassword &&
              item.roles.includes(user.role),
          )
        : !user || item.roles.includes(user.role),
  );

  return (
    <>
      {sidebarOpen ? (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#0F172A]/50 lg:hidden"
          aria-hidden="true"
        />
      ) : null}

      <aside
        aria-label="Primary navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#526B89] bg-[#3A5578] text-white transition-all duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0",
          sidebarOpen
            ? "w-64 translate-x-0"
            : "-translate-x-full lg:w-16 lg:translate-x-0",
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-[#526B89] px-3 lg:h-16",
            sidebarOpen ? "justify-between px-4" : "justify-center",
          )}
        >
          {sidebarOpen ? (
            <span className="font-heading text-xl font-bold tracking-[0.22em] text-white whitespace-nowrap">
              FYPMS
            </span>
          ) : null}

          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            className="hidden size-8 shrink-0 items-center justify-center text-white hover:bg-[#304B6D] transition-colors cursor-pointer lg:inline-flex"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="size-5" />
            ) : (
              <PanelLeftOpen className="size-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="p-1 text-white hover:bg-[#304B6D] lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (!item.exact &&
                item.href !== "/dashboard" &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                title={!sidebarOpen ? item.label : undefined}
                onClick={() => {
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 text-[15px] font-medium whitespace-nowrap transition-colors",
                  isActive
                    ? "bg-[#48B5E8] text-white"
                    : "text-white hover:bg-[#304B6D]",
                  !sidebarOpen && "lg:justify-center lg:px-2",
                )}
              >
                <Icon className="size-5 shrink-0 text-white" />
                {sidebarOpen ? (
                  <span className="truncate">{item.label}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {onLogout ? (
          <div className="border-t border-[#526B89] p-2">
            <button
              type="button"
              onClick={onLogout}
              title={!sidebarOpen ? "Logout" : undefined}
              className={cn(
                "flex w-full items-center gap-3 px-3 py-2.5 text-[15px] font-medium text-white whitespace-nowrap hover:bg-[#304B6D] transition-colors cursor-pointer",
                !sidebarOpen && "lg:justify-center lg:px-2",
              )}
            >
              <LogOut className="size-5 shrink-0 text-white" />
              {sidebarOpen ? <span>Logout</span> : null}
            </button>
          </div>
        ) : null}
      </aside>
    </>
  );
}
