"use client";

import type { ReactNode } from "react";
import { Dialog as DrawerPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { cn } from "@/lib";
import { useUiStore } from "@/stores";

interface ProposalDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | undefined;
  badge?: ReactNode;
  children: ReactNode;
}

export function ProposalDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children,
}: ProposalDrawerProps) {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const desktopLeftClass = sidebarOpen ? "lg:left-64" : "lg:left-16";

  return (
    <DrawerPrimitive.Root
      open={open}
      onOpenChange={(next) => !next && onClose()}
    >
      <DrawerPrimitive.Portal>
        <DrawerPrimitive.Backdrop
          className={cn(
            "fixed top-14 right-0 bottom-0 left-0 z-30 bg-black/15 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 lg:top-16",
            desktopLeftClass,
          )}
        />
        <DrawerPrimitive.Popup
          className={cn(
            "fixed top-14 right-0 bottom-0 z-30 flex w-[90vw] max-w-[440px] flex-col border-l border-[#E2E8F0] bg-[#F2F2F2] text-sm shadow-lg transition duration-200 ease-in-out outline-none data-ending-style:translate-x-8 data-ending-style:opacity-0 data-starting-style:translate-x-8 data-starting-style:opacity-0 sm:w-[440px] lg:top-16",
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-3">
            <div className="min-w-0 flex-1">
              <DrawerPrimitive.Title className="truncate font-heading text-sm font-semibold text-[#0F172A]">
                {title}
              </DrawerPrimitive.Title>
              {subtitle ? (
                <p className="mt-0.5 truncate text-xs text-[#64748B]">
                  {subtitle}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {badge}
              <DrawerPrimitive.Close
                aria-label="Close drawer"
                className="inline-flex size-7 shrink-0 items-center justify-center border border-[#E2E8F0] bg-white text-[#334155] transition-colors hover:border-[#48B5E8] hover:bg-[#F0F9FF] hover:text-[#0F172A] cursor-pointer"
              >
                <XIcon className="size-4" />
              </DrawerPrimitive.Close>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
            {children}
          </div>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.Root>
  );
}
