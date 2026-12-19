import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

const TONE_STYLES: Record<StatusTone, string> = {
  neutral: "border-border-default bg-bg-main text-text-body",
  info: "border-brand-primary/50 bg-brand-active text-brand-hover",
  success: "border-success/50 bg-success/10 text-text-success",
  warning: "border-border-default bg-bg-active text-text-primary",
  danger: "border-destructive/50 bg-destructive/10 text-destructive",
};

export interface StatusBadgeProps {
  label: string;
  tone?: StatusTone | undefined;
  icon?: LucideIcon | undefined;
  className?: string | undefined;
}

export function StatusBadge({
  label,
  tone = "neutral",
  icon: Icon,
  className = "",
}: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`inline-flex items-center gap-1.5 rounded-none ${TONE_STYLES[tone]} ${className}`.trim()}
    >
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </Badge>
  );
}
