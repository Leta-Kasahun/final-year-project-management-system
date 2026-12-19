"use client";

import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export interface SummaryMetricCardProps {
  label: string;
  value: string | number | undefined;
  description?: string | undefined;
  icon: LucideIcon;
  isLoading?: boolean | undefined;
  isError?: boolean | undefined;
  selected?: boolean | undefined;
  onClick?: (() => void) | undefined;
}

export function SummaryMetricCard({
  label,
  value,
  description,
  icon: Icon,
  isLoading = false,
  isError = false,
  selected = false,
  onClick,
}: SummaryMetricCardProps) {
  const content = (
    <CardContent className="flex items-start gap-3">
      <div className="bg-bg-active p-2 text-accent">
        <Icon size={20} aria-hidden="true" />
      </div>
      <div className="min-w-0 text-left">
        <h2 className="text-sm font-medium text-text-body">{label}</h2>
        {isLoading ? (
          <Skeleton role="status" aria-label={`Loading ${label}`} className="mt-2 h-6 w-12 rounded-none" />
        ) : (
          <p className="text-xl font-semibold tabular-nums text-text-primary">
            {isError ? "Unavailable" : value ?? "—"}
          </p>
        )}
        {description && (
          <p className="mt-0.5 text-xs text-text-secondary">{description}</p>
        )}
      </div>
    </CardContent>
  );

  return (
    <Card
      className={`rounded-none border py-0 ring-0 transition-colors ${
        selected
          ? "border-brand-primary bg-bg-active"
          : "border-border-default bg-bg-surface"
      }`}
    >
      {onClick ? (
        <button
          type="button"
          aria-pressed={selected}
          onClick={onClick}
          className="w-full cursor-pointer py-4 text-left hover:bg-bg-hover focus-visible:outline-2 focus-visible:outline-ring"
        >
          {content}
        </button>
      ) : (
        <div className="py-4">{content}</div>
      )}
    </Card>
  );
}
