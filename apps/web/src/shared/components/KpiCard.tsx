import type { LucideIcon } from "lucide-react";
import { Children, type ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib";

export type KpiTone = "primary" | "secondary" | "neutral" | "danger";

const ICON_TONE: Record<KpiTone, string> = {
  primary: "text-[#64748B]",
  secondary: "text-[#64748B]",
  neutral: "text-[#64748B]",
  danger: "text-[#DC2626]",
};

const BAR_TONE: Record<KpiTone, string> = {
  primary: "bg-[#48B5E8]",
  secondary: "bg-[#3A5578]",
  neutral: "bg-[#64748B]",
  danger: "bg-[#DC2626]",
};

interface KpiCardProps {
  label: string;
  value?: string | number | undefined;
  unit?: string | undefined;
  exactValue?: string | undefined;
  hint?: ReactNode;
  progress?: number | undefined;
  icon: LucideIcon;
  tone?: KpiTone;
  isLoading?: boolean;
}

export function KpiCard({
  label,
  value,
  unit,
  exactValue,
  hint,
  progress,
  icon: Icon,
  tone = "neutral",
  isLoading,
}: KpiCardProps) {
  return (
    <Card className="gap-0 rounded-none border-[#E2E8F0] bg-white py-0 shadow-none ring-0">
      <CardContent className="flex h-full flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm leading-snug font-medium text-[#64748B]">
            {label}
          </p>
          <Icon
            className={cn("size-5 shrink-0", ICON_TONE[tone])}
            strokeWidth={1.75}
            aria-hidden
          />
        </div>

        {isLoading ? (
          <div className="h-8 w-24 animate-pulse bg-[#F2F2F2]" />
        ) : (
          <p
            className="flex items-baseline gap-1.5 text-3xl leading-none font-semibold tracking-tight text-[#0F172A] tabular-nums"
            title={exactValue}
          >
            {value ?? "—"}
            {unit && value !== undefined ? (
              <span className="text-sm font-medium tracking-normal text-[#64748B]">
                {unit}
              </span>
            ) : null}
          </p>
        )}

        {isLoading && progress !== undefined ? (
          <div className="h-1.5 w-full animate-pulse bg-[#F2F2F2]" />
        ) : null}

        {progress !== undefined && !isLoading ? (
          <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-1.5 overflow-hidden bg-[#F2F2F2]"
          >
            <div
              className={cn(
                "h-full transition-[width] duration-300",
                BAR_TONE[tone],
              )}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        ) : null}

        {isLoading && hint ? (
          <div className="mt-auto h-4 w-32 animate-pulse bg-[#F2F2F2]" />
        ) : null}

        {hint && !isLoading ? (
          <div className="mt-auto text-xs text-[#64748B]">{hint}</div>
        ) : null}
      </CardContent>
    </Card>
  );
}

const GRID_COLUMNS: Record<number, string> = {
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-3 xl:grid-cols-5",
  6: "lg:grid-cols-3 2xl:grid-cols-6",
};

export function KpiGrid({ children }: { children: ReactNode }) {
  const count = Children.toArray(children).length;
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2",
        GRID_COLUMNS[count] ?? "lg:grid-cols-4",
      )}
    >
      {children}
    </div>
  );
}
