import type { ReactNode, RefObject } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs";

export interface PageHeaderProps {
  title: string;
  description: string;
  breadcrumbs?: BreadcrumbItem[] | undefined;
  context?: ReactNode | undefined;
  actions?: ReactNode | undefined;
  headingRef?: RefObject<HTMLHeadingElement | null> | undefined;
  className?: string | undefined;
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  context,
  actions,
  headingRef,
  className = "",
}: PageHeaderProps) {
  return (
    <header className={`space-y-3 ${className}`.trim()}>
      {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold tracking-tight text-text-primary focus:outline-none"
          >
            {title}
          </h1>
          <p className="text-sm text-text-secondary">{description}</p>
          {context && <div className="pt-1 text-xs text-text-secondary">{context}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
