"use client";

import type { ReactNode } from "react";
import type { BreadcrumbItem } from "@/shared/components";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar } from "./DashboardSidebar";

interface DashboardShellProps {
  children: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  onLogout?: () => void;
}

export function DashboardShell({
  children,
  breadcrumbs,
  onLogout,
}: DashboardShellProps) {
  return (
    <div className="flex min-h-screen bg-[#F2F2F2] text-[#334155]">
      <DashboardSidebar {...(onLogout ? { onLogout } : {})} />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          {...(breadcrumbs ? { breadcrumbs } : {})}
          {...(onLogout ? { onLogout } : {})}
        />

        <main className="flex-1 p-4 md:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white px-4 py-3 text-xs text-[#64748B] md:px-6">
          Final Year Project Management System
        </footer>
      </div>
    </div>
  );
}
