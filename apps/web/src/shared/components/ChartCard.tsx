"use client";

import { useState, type ReactNode } from "react";
import { Inbox } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib";

export interface DashboardSeriesItem {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface ChartCardProps {
  title: string;
  description?: string;
  action?: ReactNode;
  footer?: ReactNode;
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyMessage?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

export function ChartCard({
  title,
  description,
  action,
  footer,
  isLoading,
  isEmpty,
  emptyMessage = "No data available",
  className,
  bodyClassName = "min-h-56",
  children,
}: ChartCardProps) {
  return (
    <Card
      className={cn(
        "gap-4 rounded-none border-[#E2E8F0] bg-white py-5 shadow-none ring-0",
        className,
      )}
    >
      <CardHeader className="px-5">
        <CardTitle className="text-base font-semibold text-[#0F172A]">
          {title}
        </CardTitle>
        {description ? (
          <CardDescription className="text-xs text-[#64748B]">
            {description}
          </CardDescription>
        ) : null}
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      <CardContent className="flex-1 px-5">
        {isLoading ? (
          <div className={cn("w-full animate-pulse bg-[#F2F2F2]", bodyClassName)} />
        ) : isEmpty ? (
          <div
            className={cn(
              "flex flex-col items-center justify-center gap-2 text-center text-sm text-[#64748B]",
              bodyClassName,
            )}
          >
            <Inbox className="size-8 opacity-50" aria-hidden />
            <span>{emptyMessage}</span>
          </div>
        ) : (
          children
        )}
      </CardContent>
      {footer ? (
        <CardFooter className="border-t border-[#E2E8F0] px-5 pt-3 text-xs text-[#64748B]">
          {footer}
        </CardFooter>
      ) : null}
    </Card>
  );
}

function formatShare(value: number, total: number): string {
  if (total <= 0) return "0%";
  const pct = (value / total) * 100;
  return `${pct >= 10 || pct === 0 ? Math.round(pct) : pct.toFixed(1)}%`;
}

interface DonutChartProps {
  items: DashboardSeriesItem[];
  totalLabel: string;
}

export function DonutChart({ items, totalLabel }: DonutChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const activeSegments = items.filter((item) => item.value > 0);

  const radius = 68;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  const gap = activeSegments.length > 1 ? 3 : 0;

  const arcs = activeSegments.reduce<
    Array<
      DashboardSeriesItem & {
        dashLength: number;
        dashOffset: number;
        endOffset: number;
      }
    >
  >((acc, item) => {
    const prev = acc.at(-1);
    const startOffset = prev ? prev.endOffset : 0;
    const portion = total > 0 ? item.value / total : 0;
    const rawLength = portion * circumference;
    const dashLength = Math.max(0, rawLength - gap);
    return [
      ...acc,
      {
        ...item,
        dashLength,
        dashOffset: -startOffset,
        endOffset: startOffset + rawLength,
      },
    ];
  }, []);

  const hoveredItem = hoveredKey
    ? items.find((i) => i.key === hoveredKey)
    : undefined;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative size-44 shrink-0">
        <svg viewBox="0 0 180 180" className="size-full -rotate-90">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#F2F2F2"
            strokeWidth={strokeWidth}
          />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={hoveredKey === arc.key ? strokeWidth + 3 : strokeWidth}
              strokeDasharray={`${arc.dashLength} ${circumference}`}
              strokeDashoffset={arc.dashOffset}
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredKey(arc.key)}
              onMouseLeave={() => setHoveredKey(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-semibold text-[#0F172A] tabular-nums">
            {hoveredItem ? hoveredItem.value : total}
          </span>
          <span className="max-w-[96px] truncate text-xs text-[#64748B]">
            {hoveredItem ? hoveredItem.label : totalLabel}
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-2.5">
        {items.map((item) => (
          <li
            key={item.key}
            onMouseEnter={() => setHoveredKey(item.key)}
            onMouseLeave={() => setHoveredKey(null)}
            className={cn(
              "flex items-center gap-3 px-1.5 py-0.5 text-sm transition-colors",
              hoveredKey === item.key && "bg-[#F0F9FF]",
            )}
          >
            <span
              className="size-2.5 shrink-0"
              style={{ backgroundColor: item.color }}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate text-[#334155]">
              {item.label}
            </span>
            <span className="font-medium text-[#0F172A] tabular-nums">
              {item.value}
            </span>
            <span className="w-12 text-right text-xs text-[#64748B] tabular-nums">
              {formatShare(item.value, total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarList({ items }: { items: DashboardSeriesItem[] }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);

  return (
    <ul className="space-y-4">
      {items.map((item) => {
        const sharePct = total > 0 ? (item.value / total) * 100 : 0;
        return (
          <li key={item.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-[#334155]">
                {item.label}
              </span>
              <span className="shrink-0 font-medium text-[#0F172A] tabular-nums">
                {item.value}
                <span className="ml-2 text-xs font-normal text-[#64748B]">
                  {formatShare(item.value, total)}
                </span>
              </span>
            </div>
            <div className="h-2 overflow-hidden bg-[#F2F2F2]">
              <div
                className="h-full transition-[width] duration-300"
                style={{
                  width: `${sharePct}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
