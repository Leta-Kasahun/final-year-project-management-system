"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactElement } from "react";
import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DASHBOARD_NAV_ITEMS, ROLE_HOME_ROUTE, ROUTES } from "@/constants";
import { cn } from "@/lib";
import { useAuthStore, useUiStore } from "@/stores";

interface DashboardSidebarProps {
  onLogout?: () => void;
}

const NAV_ITEM_TRANSITION =
  "transition-[width,height,padding,opacity,background-color,color,border-color,letter-spacing] duration-200";

const NAV_ITEM_HOVER = cn(
  "relative",
  "before:pointer-events-none before:absolute before:top-0 before:left-0 before:h-full before:w-[3px] before:rounded-none before:bg-[#48B5E8] before:opacity-0 before:transition-opacity before:duration-200",
  "hover:bg-[#304B6D] hover:tracking-wide hover:text-white hover:before:opacity-100",
);

function CollapsedTooltip({
  enabled,
  label,
  children,
}: {
  enabled: boolean;
  label: string;
  children: ReactElement;
}) {
  if (!enabled) return children;
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent
        side="right"
        sideOffset={8}
        className="hidden rounded-none border border-[#526B89] bg-[#0F172A] px-2.5 py-1.5 text-xs font-medium text-white shadow-md lg:inline-flex"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "b" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  const visibleItems = DASHBOARD_NAV_ITEMS.filter((item) =>
    item.requiresCompletedLogin
      ? Boolean(
          user?.firstLoginCompleted &&
            !user.mustChangePassword &&
            item.roles.includes(user.role),
        )
      : !user || item.roles.includes(user.role),
  );

  const toggleButton = (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
      className="hidden size-8 shrink-0 items-center justify-center border border-transparent text-white transition-colors hover:border-[#526B89] hover:bg-[#304B6D] cursor-pointer lg:inline-flex"
    >
      {sidebarOpen ? (
        <PanelLeftClose className="size-4" />
      ) : (
        <PanelLeftOpen className="size-4" />
      )}
    </button>
  );

  return (
    <TooltipProvider delay={80}>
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
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#526B89] bg-[#3A5578] text-white transition-[width,transform] duration-200 ease-linear lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0",
          sidebarOpen
            ? "w-64 translate-x-0"
            : "-translate-x-full lg:w-16 lg:translate-x-0",
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-[#526B89] px-3 transition-[padding] duration-200 lg:h-16",
            sidebarOpen ? "justify-between px-4" : "justify-center",
          )}
        >
          <span
            className={cn(
              "overflow-hidden font-heading text-xl font-bold tracking-[0.22em] text-white whitespace-nowrap transition-[max-width,opacity] duration-200",
              sidebarOpen
                ? "max-w-[160px] opacity-100"
                : "max-w-0 opacity-0",
            )}
          >
            FYPMS
          </span>

          <CollapsedTooltip
            enabled={!sidebarOpen}
            label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar (Ctrl+B)"}
          >
            {toggleButton}
          </CollapsedTooltip>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="p-1 text-white hover:bg-[#304B6D] lg:hidden cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const homeRoute = user ? ROLE_HOME_ROUTE[user.role] : undefined;
            const isActive =
              pathname === item.href ||
              (item.href === ROUTES.DASHBOARD.ROOT &&
                Boolean(homeRoute && pathname === homeRoute)) ||
              (!item.exact &&
                item.href !== ROUTES.DASHBOARD.ROOT &&
                pathname.startsWith(item.href));

            const linkEl = (
              <Link
                href={item.href}
                onClick={() => {
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                className={cn(
                  "flex items-center px-3 py-2.5 text-[15px] font-medium whitespace-nowrap",
                  NAV_ITEM_TRANSITION,
                  isActive
                    ? "bg-[#48B5E8] text-white hover:tracking-normal"
                    : cn("text-white/90", NAV_ITEM_HOVER),
                  sidebarOpen ? "gap-3" : "lg:justify-center lg:gap-0 lg:px-2",
                )}
              >
                <Icon className="size-5 shrink-0 text-white" />
                <span
                  className={cn(
                    "overflow-hidden truncate transition-[max-width,opacity] duration-200",
                    sidebarOpen
                      ? "max-w-[180px] opacity-100"
                      : "max-w-0 opacity-0",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            );

            return (
              <CollapsedTooltip
                key={item.href}
                enabled={!sidebarOpen}
                label={item.label}
              >
                {linkEl}
              </CollapsedTooltip>
            );
          })}
        </nav>

        {onLogout ? (
          <div className="border-t border-[#526B89] p-2">
            <CollapsedTooltip enabled={!sidebarOpen} label="Logout">
              <button
                type="button"
                onClick={onLogout}
                className={cn(
                  "flex w-full items-center px-3 py-2.5 text-[15px] font-medium text-white/90 whitespace-nowrap cursor-pointer",
                  NAV_ITEM_TRANSITION,
                  NAV_ITEM_HOVER,
                  sidebarOpen ? "gap-3" : "lg:justify-center lg:gap-0 lg:px-2",
                )}
              >
                <LogOut className="size-5 shrink-0 text-white" />
                <span
                  className={cn(
                    "overflow-hidden transition-[max-width,opacity] duration-200",
                    sidebarOpen
                      ? "max-w-[160px] opacity-100"
                      : "max-w-0 opacity-0",
                  )}
                >
                  Logout
                </span>
              </button>
            </CollapsedTooltip>
          </div>
        ) : null}
      </aside>
    </TooltipProvider>
  );
}
