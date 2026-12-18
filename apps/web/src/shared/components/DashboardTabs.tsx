"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib";
import { DashboardSkeleton } from "./PageSkeleton";

export interface DashboardTabItem {
  id: string;
  label: string;
  icon: LucideIcon;
  content: ReactNode;
}

interface DashboardTabsProps {
  tabs: readonly DashboardTabItem[];
  defaultTab?: string;
  className?: string;
}

function DashboardTabsInner({
  tabs,
  defaultTab,
  className,
}: DashboardTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const requestedView = searchParams.get("view");
  const fallbackId = defaultTab ?? tabs[0]?.id ?? "";
  const activeTab = tabs.find((t) => t.id === requestedView) ?? tabs.find((t) => t.id === fallbackId) ?? tabs[0];

  const handleSelect = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  if (!activeTab) return null;

  return (
    <div className={cn("space-y-4", className)}>
      <nav
        aria-label="Dashboard overview tabs"
        className="no-scrollbar flex w-full items-center gap-1 overflow-x-auto rounded-none border border-[#E2E8F0] bg-white px-2 pt-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelect(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-none border-b-2 px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                isActive
                  ? "border-[#48B5E8] text-[#0F172A]"
                  : "border-transparent text-[#64748B] hover:border-[#E2E8F0] hover:text-[#0F172A]",
              )}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <div role="tabpanel">{activeTab.content}</div>
    </div>
  );
}

export function DashboardTabs(props: DashboardTabsProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardTabsInner {...props} />
    </Suspense>
  );
}
