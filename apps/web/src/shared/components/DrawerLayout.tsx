import type { ReactNode } from "react";
import { cn } from "@/lib";

export interface DrawerKeyValueItem {
  label: string;
  value: ReactNode;
  mono?: boolean | undefined;
}

interface DrawerKeyValueListProps {
  items: readonly DrawerKeyValueItem[];
  className?: string | undefined;
}

export function DrawerKeyValueList({
  items,
  className,
}: DrawerKeyValueListProps) {
  return (
    <dl className={cn("divide-y divide-[#E2E8F0]", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-4"
        >
          <dt className="text-xs font-medium text-[#64748B]">{item.label}</dt>
          <dd
            className={cn(
              "min-w-0 text-sm text-[#0F172A] break-words",
              item.mono && "font-mono text-xs text-[#334155]",
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface DrawerSectionProps {
  title?: string | undefined;
  meta?: ReactNode | undefined;
  className?: string | undefined;
  children: ReactNode;
}

export function DrawerSection({
  title,
  meta,
  className,
  children,
}: DrawerSectionProps) {
  return (
    <section className={cn("space-y-3 py-4 first:pt-0 last:pb-0", className)}>
      {title ? (
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
            {title}
          </h3>
          {meta}
        </div>
      ) : null}
      {children}
    </section>
  );
}
