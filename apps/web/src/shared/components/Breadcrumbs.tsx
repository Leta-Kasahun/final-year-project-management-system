"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { resolveNavBreadcrumbs, ROUTES } from "@/constants";
import { cn } from "@/lib";
import { useAuthStore } from "@/stores";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items?: BreadcrumbItem[];
  variant?: "default" | "header";
  className?: string;
}

function formatSegment(segment: string): string {
  return segment
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function Breadcrumbs({
  items,
  variant = "default",
  className,
}: BreadcrumbsProps) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);

  const navTrail = items ? null : resolveNavBreadcrumbs(pathname, user?.role);

  const resolvedItems: BreadcrumbItem[] =
    items ??
    navTrail ??
    pathname
      .split("/")
      .filter((segment) => segment && segment !== "dashboard")
      .map((segment) => ({ label: formatSegment(segment) }));

  if (resolvedItems.length === 0) return null;

  const isHeader = variant === "header";

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "no-scrollbar flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-sm",
        className,
      )}
    >
      <Link
        href={ROUTES.DASHBOARD.ROOT}
        className={cn(
          "inline-flex items-center transition-colors",
          isHeader
            ? "text-white hover:text-[#EAF7FE]"
            : "text-[#64748B] hover:text-[#48B5E8]",
        )}
        aria-label="Dashboard home"
      >
        <Home className="size-4" />
      </Link>

      {resolvedItems.map((item, idx) => (
        <span
          key={`${item.label}-${idx}`}
          className="inline-flex items-center gap-1.5"
        >
          <ChevronRight
            className={cn(
              "size-3.5",
              isHeader ? "text-white" : "text-[#94A3B8]",
            )}
            aria-hidden="true"
          />
          {item.href ? (
            <Link
              href={item.href}
              className={cn(
                "transition-colors",
                isHeader
                  ? "text-white hover:text-[#EAF7FE]"
                  : "text-[#64748B] hover:text-[#48B5E8]",
              )}
            >
              {item.label}
            </Link>
          ) : (
            <span
              className={cn(
                "font-semibold",
                isHeader ? "text-white" : "text-[#0F172A]",
              )}
            >
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
