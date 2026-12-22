"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactElement } from "react";
import {
  ChevronDown,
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
import {
  DASHBOARD_NAV_ITEMS,
  NAV_GROUPS,
  isNavItemActive,
  type NavItem,
} from "@/constants";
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
  const [groupOverrides, setGroupOverrides] = useState<Record<string, boolean>>(
    {},
  );
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (pathname) {
      setActivePath(pathname);
    }
  }, [pathname, setActivePath]);

  useEffect(() => {
    const activeLink = navRef.current?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    activeLink?.scrollIntoView({ block: "nearest" });
  }, [pathname, sidebarOpen]);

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

  const topStandaloneItems = visibleItems.filter(
    (item) => !item.groupId && !item.bottom,
  );
  const bottomStandaloneItems = visibleItems.filter(
    (item) => !item.groupId && item.bottom,
  );

  const closeMobileDrawer = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const renderTopLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = isNavItemActive(item, pathname, user?.role);

    return (
      <CollapsedTooltip
        key={`${item.href}-${item.label}`}
        enabled={!sidebarOpen}
        label={item.label}
      >
        <Link
          href={item.href}
          onClick={closeMobileDrawer}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center px-3 py-2.5 text-[14px] font-medium whitespace-nowrap",
            NAV_ITEM_TRANSITION,
            active
              ? "bg-[#48B5E8] text-white"
              : cn("text-white/90", NAV_ITEM_HOVER),
            sidebarOpen ? "gap-3" : "lg:justify-center lg:gap-0 lg:px-2",
          )}
        >
          <Icon className="size-4.5 shrink-0 text-white" />
          <span
            className={cn(
              "overflow-hidden truncate transition-[max-width,opacity] duration-200",
              sidebarOpen ? "max-w-[180px] opacity-100" : "max-w-0 opacity-0",
            )}
          >
            {item.label}
          </span>
        </Link>
      </CollapsedTooltip>
    );
  };

  const toggleButton = (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
      className="hidden size-8 shrink-0 cursor-pointer items-center justify-center border border-transparent text-white transition-colors hover:border-[#526B89] hover:bg-[#304B6D] lg:inline-flex"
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
            "flex h-14 shrink-0 items-center border-b border-[#526B89] px-3 transition-[padding] duration-200 lg:h-16",
            sidebarOpen ? "justify-between px-4" : "justify-center",
          )}
        >
          <span
            className={cn(
              "overflow-hidden font-heading text-xl font-bold tracking-[0.22em] text-white whitespace-nowrap transition-[max-width,opacity] duration-200",
              sidebarOpen ? "max-w-[160px] opacity-100" : "max-w-0 opacity-0",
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
            className="cursor-pointer p-1 text-white hover:bg-[#304B6D] lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav
          ref={navRef}
          className="sidebar-scrollbar min-h-0 flex-1 space-y-1 overflow-x-hidden overflow-y-auto overscroll-contain p-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {topStandaloneItems.map(renderTopLink)}

          {NAV_GROUPS.map((group) => {
            const children = visibleItems.filter(
              (item) => item.groupId === group.id,
            );
            if (children.length === 0) return null;
            if (children.length === 1 && children[0]) {
              return renderTopLink(children[0]);
            }

            const GroupIcon = group.icon;
            const hasActiveChild = children.some((child) =>
              isNavItemActive(child, pathname, user?.role),
            );
            const isExpanded =
              groupOverrides[`${group.id}:${pathname}`] ?? hasActiveChild;

            const handleGroupClick = () => {
              if (!sidebarOpen) {
                setSidebarOpen(true);
                setGroupOverrides((prev) => ({
                  ...prev,
                  [`${group.id}:${pathname}`]: true,
                }));
                return;
              }
              setGroupOverrides((prev) => ({
                ...prev,
                [`${group.id}:${pathname}`]: !isExpanded,
              }));
            };

            return (
              <div key={group.id} className="space-y-0.5">
                <CollapsedTooltip enabled={!sidebarOpen} label={group.label}>
                  <button
                    type="button"
                    aria-expanded={sidebarOpen ? isExpanded : false}
                    onClick={handleGroupClick}
                    className={cn(
                      "flex w-full cursor-pointer items-center px-3 py-2.5 text-[14px] font-medium whitespace-nowrap",
                      NAV_ITEM_TRANSITION,
                      hasActiveChild && (!sidebarOpen || !isExpanded)
                        ? "bg-[#304B6D] text-white"
                        : cn("text-white/90", NAV_ITEM_HOVER),
                      sidebarOpen
                        ? "justify-between gap-2"
                        : "lg:justify-center lg:gap-0 lg:px-2",
                    )}
                  >
                    <span
                      className={cn(
                        "flex min-w-0 items-center",
                        sidebarOpen ? "gap-3" : "gap-0",
                      )}
                    >
                      <GroupIcon className="size-4.5 shrink-0 text-white" />
                      <span
                        className={cn(
                          "overflow-hidden truncate transition-[max-width,opacity] duration-200",
                          sidebarOpen
                            ? "max-w-[155px] opacity-100"
                            : "max-w-0 opacity-0",
                        )}
                      >
                        {group.label}
                      </span>
                    </span>

                    {sidebarOpen ? (
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-white/75 transition-transform duration-200",
                          isExpanded ? "rotate-180" : "rotate-0",
                        )}
                      />
                    ) : null}
                  </button>
                </CollapsedTooltip>

                {sidebarOpen ? (
                  <div
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-200",
                      isExpanded
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="ml-5 space-y-0.5 border-l border-white/20 py-0.5 pl-2.5">
                        {children.map((child) => {
                          const ChildIcon = child.icon;
                          const active = isNavItemActive(
                            child,
                            pathname,
                            user?.role,
                          );
                          return (
                            <Link
                              key={`${child.href}-${child.label}`}
                              href={child.href}
                              onClick={closeMobileDrawer}
                              aria-current={active ? "page" : undefined}
                              className={cn(
                                "flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium whitespace-nowrap transition-[background-color,color,letter-spacing] duration-200",
                                active
                                  ? "bg-[#48B5E8] font-semibold text-white"
                                  : "text-white/80 hover:bg-[#304B6D] hover:tracking-wide hover:text-white",
                              )}
                            >
                              <ChildIcon className="size-3.5 shrink-0" />
                              <span className="truncate">{child.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}

          {bottomStandaloneItems.map(renderTopLink)}
        </nav>

        {onLogout ? (
          <div className="shrink-0 border-t border-[#526B89] p-2">
            <CollapsedTooltip enabled={!sidebarOpen} label="Logout">
              <button
                type="button"
                onClick={onLogout}
                className={cn(
                  "flex w-full cursor-pointer items-center px-3 py-2.5 text-[14px] font-medium text-white/90 whitespace-nowrap",
                  NAV_ITEM_TRANSITION,
                  NAV_ITEM_HOVER,
                  sidebarOpen ? "gap-3" : "lg:justify-center lg:gap-0 lg:px-2",
                )}
              >
                <LogOut className="size-4.5 shrink-0 text-white" />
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
