"use client";

import type { ReactNode } from "react";
import { MoreVertical } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib";

export interface RowActionItem {
  readonly label: string;
  readonly icon?: ReactNode;
  readonly onClick: () => void;
  readonly variant?: "default" | "destructive";
  readonly separatorBefore?: boolean;
}

interface RowActionMenuProps {
  readonly ariaLabel: string;
  readonly items: readonly RowActionItem[];
  readonly menuWidthClassName?: string;
}

export function RowActionMenu({
  ariaLabel,
  items,
  menuWidthClassName = "w-44",
}: RowActionMenuProps) {
  if (items.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={ariaLabel}
            className="inline-flex size-8 cursor-pointer items-center justify-center text-[#334155] transition-colors hover:bg-[#EAF7FE] hover:text-[#0F172A]"
          >
            <MoreVertical className="size-4" />
          </button>
        }
      />
      <DropdownMenuContent
        align="end"
        className={cn(
          "rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md",
          menuWidthClassName,
        )}
      >
        {items.map((item) => (
          <div key={item.label}>
            {item.separatorBefore ? (
              <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
            ) : null}
            <DropdownMenuItem
              variant={item.variant ?? "default"}
              onClick={item.onClick}
              className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
            >
              {item.icon ? (
                <span className="shrink-0 text-[#3A5578]">{item.icon}</span>
              ) : null}
              <span>{item.label}</span>
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
