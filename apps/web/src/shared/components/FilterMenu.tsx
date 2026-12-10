"use client";

import { useState } from "react";
import { Check, Filter, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib";
import type { SelectOption } from "@/shared/types";

interface FilterMenuProps {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  defaultValue?: string;
  ariaLabel?: string;
  searchPlaceholder?: string;
}

export function FilterMenu({
  value,
  onValueChange,
  options,
  defaultValue = "ALL",
  ariaLabel = "Filter",
  searchPlaceholder = "Search...",
}: FilterMenuProps) {
  const [query, setQuery] = useState("");
  const isFiltered = value !== defaultValue;

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <DropdownMenu onOpenChange={(open) => !open && setQuery("")}>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={ariaLabel}
            title={ariaLabel}
            className={cn(
              "relative inline-flex size-10 shrink-0 items-center justify-center border transition-colors cursor-pointer",
              isFiltered
                ? "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
                : "border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F0F9FF] hover:text-[#0F172A]",
            )}
          >
            <Filter className="size-4" />
            {isFiltered ? (
              <span
                data-circular="true"
                className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#48B5E8]"
              />
            ) : null}
          </button>
        }
      />

      <DropdownMenuContent
        align="start"
        className="w-56 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
      >
        <div
          className="relative mb-1 border-b border-[#E2E8F0] pb-1"
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-[#94A3B8]" />
          <input
            type="text"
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
