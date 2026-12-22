"use client";

import type { ReactNode } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib";
import { useUiStore } from "@/stores";

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | undefined;
  badge?: ReactNode;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg" | "xl";
  dismissible?: boolean;
  finalFocus?: (() => HTMLElement | null) | undefined;
  bodyClassName?: string;
  children: ReactNode;
}

const SIZE_CLASSES = {
  md: "sm:max-w-xl",
  lg: "sm:max-w-2xl",
  xl: "sm:max-w-4xl",
} as const;

export function SideDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  headerExtra,
  footer,
  size = "lg",
  dismissible = true,
  finalFocus,
  bodyClassName,
  children,
}: SideDrawerProps) {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const sidebarOffsetClass = sidebarOpen ? "lg:left-64" : "lg:left-16";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && dismissible) onClose();
      }}
    >
      <DialogPortal>
        <DialogPrimitive.Backdrop
          data-slot="dialog-overlay"
          className={cn(
            "fixed inset-y-0 right-0 left-0 z-50 bg-[#0F172A]/15 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
            sidebarOffsetClass,
          )}
        />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          {...(finalFocus ? { finalFocus } : {})}
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col rounded-none border-l border-[#E2E8F0] bg-white text-sm text-[#334155] shadow-xl outline-none duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-right data-closed:animate-out data-closed:fade-out-0 data-closed:slide-out-to-right",
            SIZE_CLASSES[size],
          )}
        >
          <div className="shrink-0 border-b border-[#E2E8F0] bg-white px-5 py-3.5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <DialogTitle className="line-clamp-2 text-base font-semibold leading-snug text-[#0F172A]">
                  {title}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {subtitle ?? title}
                </DialogDescription>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {badge}
                {dismissible ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={onClose}
                    aria-label="Close panel"
                    className="size-8 cursor-pointer rounded-none text-[#64748B] transition-colors hover:bg-[#F2F2F2] hover:text-[#0F172A]"
                  >
                    <X className="size-4" />
                  </Button>
                ) : null}
              </div>
            </div>

            {headerExtra ? (
              <div className="mt-3 border-t border-[#E2E8F0] pt-3">
                {headerExtra}
              </div>
            ) : null}
          </div>

          <div
            className={cn(
              "flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5",
              bodyClassName,
            )}
          >
            {children}
          </div>

          {footer ? (
            <div className="shrink-0 border-t border-[#E2E8F0] bg-white px-5 py-3 sm:px-6">
              {footer}
            </div>
          ) : null}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
