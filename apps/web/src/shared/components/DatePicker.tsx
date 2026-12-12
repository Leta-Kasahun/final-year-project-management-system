"use client";

import { useState, useSyncExternalStore } from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib";
import {
  formatDisplayDate,
  getTodayIso,
  parseIsoYearMonth,
  toIsoDate,
} from "@/shared/utils";

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  minDate?: string | undefined;
  maxDate?: string | undefined;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const emptySubscribe = () => () => {};

export function DatePicker({
  id,
  value,
  onChange,
  minDate,
  maxDate,
  placeholder = "Select date",
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const todayIso = useSyncExternalStore(emptySubscribe, getTodayIso, () => "");
  const initial = parseIsoYearMonth(value || minDate);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      const target = parseIsoYearMonth(value || minDate || getTodayIso());
      setViewYear(target.year);
      setViewMonth(target.month);
    }
    setOpen(nextOpen);
  };

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isDisabledDay = (iso: string): boolean => {
    if (minDate && iso < minDate) return true;
    if (maxDate && iso > maxDate) return true;
    return false;
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <div className={cn("relative flex items-center", className)}>
        <PopoverPrimitive.Trigger
          id={id}
          disabled={disabled}
          className={cn(
            "inline-flex h-10 w-full items-center justify-between border border-[#E2E8F0] bg-white px-3 text-sm transition-colors hover:bg-[#F0F9FF] focus-visible:border-[#0EA5E9] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
            value ? "text-[#0F172A]" : "text-[#94A3B8]",
            value && !disabled && "pr-8",
          )}
        >
          <span className="truncate">
            {value ? formatDisplayDate(value) : placeholder}
          </span>
          <Calendar className="ml-2 size-4 shrink-0 text-[#64748B]" />
        </PopoverPrimitive.Trigger>

        {value && !disabled ? (
          <button
            type="button"
            aria-label="Clear date"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            className="absolute right-8 inline-flex size-6 items-center justify-center text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          align="start"
          sideOffset={6}
          className="z-50"
        >
          <PopoverPrimitive.Popup className="w-72 border border-[#E2E8F0] bg-white p-3 text-[#0F172A] shadow-md outline-none">
            <div className="mb-3 flex items-center justify-between border-b border-[#E2E8F0] pb-2">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="inline-flex size-7 items-center justify-center border border-[#E2E8F0] text-[#334155] hover:bg-[#EAF7FE] hover:text-[#279FD8] cursor-pointer"
              >
                <ChevronLeft className="size-4" />
              </button>

              <span className="text-sm font-semibold text-[#0F172A]">
                {MONTHS[viewMonth]} {viewYear}
              </span>

              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="inline-flex size-7 items-center justify-center border border-[#E2E8F0] text-[#334155] hover:bg-[#EAF7FE] hover:text-[#279FD8] cursor-pointer"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((day) => (
                <span
                  key={day}
                  className="py-1 text-xs font-medium text-[#64748B]"
                >
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                <span key={`empty-${idx}`} />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const iso = toIsoDate(viewYear, viewMonth, day);
                const selected = value === iso;
                const isToday = Boolean(todayIso && todayIso === iso);
                const dayDisabled = isDisabledDay(iso);

                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={dayDisabled}
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className={cn(
                      "inline-flex h-8 w-full items-center justify-center text-xs font-medium transition-colors cursor-pointer",
                      selected
                        ? "bg-[#48B5E8] text-white"
                        : isToday
                          ? "border border-[#48B5E8] text-[#279FD8] hover:bg-[#EAF7FE]"
                          : "text-[#0F172A] hover:bg-[#EAF7FE] hover:text-[#279FD8]",
                      dayDisabled &&
                        "cursor-not-allowed text-[#94A3B8] opacity-50 hover:bg-transparent hover:text-[#94A3B8]",
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-2">
              <button
                type="button"
                disabled={!todayIso || isDisabledDay(todayIso)}
                onClick={() => {
                  if (todayIso) {
                    onChange(todayIso);
                    setOpen(false);
                  }
                }}
                className="text-xs font-medium text-[#48B5E8] hover:text-[#279FD8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Today
              </button>
              {value ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="text-xs font-medium text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
