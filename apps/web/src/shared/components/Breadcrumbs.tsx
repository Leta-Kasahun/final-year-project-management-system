"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { ROUTES } from "@/constants";
import { cn } from "@/lib";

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

  const resolvedItems: BreadcrumbItem[] =
    items ??
    pathname
      .split("/")
      .filter(Boolean)
      .map((segment, index, arr) => {
        const href = `/${arr.slice(0, index + 1).join("/")}`;
        const isLast = index === arr.length - 1;
        return isLast
          ? { label: formatSegment(segment) }
          : { label: formatSegment(segment), href };
      });

  if (resolvedItems.length === 0) return null;

  const isHeader = variant === "header";

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex flex-wrap items-center gap-1.5 text-sm", className)}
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
        <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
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
