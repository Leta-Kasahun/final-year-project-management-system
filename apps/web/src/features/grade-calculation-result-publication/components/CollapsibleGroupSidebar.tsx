"use client";

import type { ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib";

interface CollapsibleGroupSidebarProps {
  ariaLabel: string;
  title: string;
  count?: number | undefined;
  selectedLabel?: string | undefined;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  children: ReactNode;
  sidebarWidthClassName?: string;
  mainContent: ReactNode;
}

export function CollapsibleGroupSidebar({
  ariaLabel,
  title,
  count,
  selectedLabel,
  isCollapsed,
  onToggleCollapse,
  children,
  sidebarWidthClassName = "lg:w-72 xl:w-80",
  mainContent,
}: CollapsibleGroupSidebarProps) {
  return (
    <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-start">
      <aside
        aria-label={ariaLabel}
        className={cn(
          "w-full shrink-0 border border-border-default bg-bg-surface transition-all duration-200",
          isCollapsed ? "lg:w-12" : sidebarWidthClassName,
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2 p-3",
            isCollapsed
              ? "justify-between lg:justify-center lg:px-2"
              : "justify-between border-b border-border-default px-4 py-3",
          )}
        >
          {isCollapsed ? (
            <>
              <div className="flex min-w-0 items-center gap-2 lg:hidden">
                <span className="truncate text-sm font-semibold uppercase tracking-wide text-accent">
                  {title}
                </span>
                {typeof count === "number" && (
                  <span className="text-xs text-text-secondary">({count})</span>
                )}
                {selectedLabel && (
                  <span className="truncate text-xs text-text-secondary">
                    · {selectedLabel}
                  </span>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-expanded={false}
                aria-label={`Expand ${title.toLowerCase()}`}
                title={`Expand ${title}${typeof count === "number" ? ` (${count})` : ""}`}
                onClick={onToggleCollapse}
                className="size-8 shrink-0 cursor-pointer rounded-none text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              >
                <PanelLeftOpen className="size-5" />
              </Button>
            </>
          ) : (
            <>
              <div className="flex min-w-0 items-center gap-2">
                <h2 className="truncate text-sm font-semibold uppercase tracking-wide text-accent">
                  {title}
                </h2>
                {typeof count === "number" && (
                  <span className="text-xs text-text-secondary">{count}</span>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-expanded={true}
                aria-label={`Collapse ${title.toLowerCase()}`}
                title={`Collapse ${title}`}
                onClick={onToggleCollapse}
                className="size-8 shrink-0 cursor-pointer rounded-none text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              >
                <PanelLeftClose className="size-5" />
              </Button>
            </>
          )}
        </div>

        {isCollapsed && typeof count === "number" && (
          <div
            className="hidden border-t border-border-default py-2 text-center text-xs font-medium text-text-secondary lg:block"
            title={`${count} ${title.toLowerCase()}`}
          >
            {count}
          </div>
        )}

        {!isCollapsed && <div className="space-y-3 p-4">{children}</div>}
      </aside>

      <div className="min-w-0 flex-1 space-y-5">{mainContent}</div>
    </div>
  );
}
