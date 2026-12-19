import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export interface EmptyStateProps {
  icon?: LucideIcon | undefined;
  title: string;
  description?: string | undefined;
  action?: ReactNode | undefined;
  className?: string | undefined;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={`flex flex-col items-start gap-2 border border-border-default bg-bg-surface p-6 text-left ${className}`.trim()}
    >
      <div className="flex items-center gap-2 text-text-primary">
        {Icon && <Icon className="size-5 shrink-0 text-text-secondary" aria-hidden="true" />}
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      {description && <p className="text-sm text-text-secondary">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
