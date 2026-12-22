import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

const TONE_STYLES: Record<StatusTone, string> = {
  neutral: "border-[#E2E8F0] bg-[#F2F2F2] text-[#334155]",
  info: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  success: "border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578]",
  warning: "border-[#E2E8F0] bg-[#EAF0F6] text-[#3A5578]",
  danger: "border-[#E2E8F0] bg-[#FEF2F2] text-[#DC2626]",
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
