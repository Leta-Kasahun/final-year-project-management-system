"use client";

import { useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib";
import type { SelectOption } from "@/shared/types";

interface FilterSelectProps {
  value: string;
  ariaLabel?: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
}

export function FilterSelect({
  value,
  ariaLabel,
  onValueChange,
  options,
  placeholder = "Select option",
  searchPlaceholder = "Search...",
  className,
}: FilterSelectProps) {
  const [query, setQuery] = useState("");
  const selectedOption = options.find((opt) => opt.value === value);

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <DropdownMenu onOpenChange={(open) => !open && setQuery("")}>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={ariaLabel ? `${ariaLabel}: ${selectedOption?.label ?? placeholder}` : undefined}
            className={cn(
              "inline-flex h-10 w-full items-center justify-between border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] hover:bg-[#F0F9FF] transition-colors cursor-pointer sm:w-52",
              className,
            )}
          >
            <span className={cn("truncate", !selectedOption && "text-[#94A3B8]")}>
              {selectedOption?.label ?? placeholder}
            </span>
            <ChevronDown className="ml-2 size-4 shrink-0 text-[#64748B]" />
          </button>
        }
      />

      <DropdownMenuContent
        align="start"
        className="w-[var(--anchor-width)] min-w-52 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
      >
        <div
          className="relative mb-1 border-b border-[#E2E8F0] pb-1"
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-[#94A3B8]" />
          <input
            type="text"
            aria-label={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-8 w-full border border-[#E2E8F0] bg-[#F2F2F2]/40 pr-2 pl-8 text-xs text-[#0F172A] outline-none focus:border-[#48B5E8]"
          />
        </div>

        <div className="max-h-52 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[#64748B]">No matches found</p>
          ) : (
            filtered.map((option) => {
              const selected = option.value === value;
              return (
                <DropdownMenuItem
                  key={option.value}
                  onClick={() => onValueChange(option.value)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-none px-3 py-2 text-sm hover:bg-[#F0F9FF]",
                    selected && "bg-[#EAF7FE] font-medium text-[#279FD8]",
                  )}
                >
                  <span>{option.label}</span>
                  {selected ? (
                    <Check className="size-4 text-[#48B5E8]" />
                  ) : null}
                </DropdownMenuItem>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
