"use client";

import type { ReactNode } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | undefined;
  badge?: ReactNode;
  children: ReactNode;
}

export function SideDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children,
}: SideDrawerProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-2xl flex-col border-l border-border-default bg-bg-surface text-sm text-text-primary shadow-xl outline-none duration-150 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
        >
          <div className="shrink-0 border-b border-border-default bg-bg-surface px-6 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="text-lg font-semibold text-text-primary">
                  {title}
                </DialogTitle>
                {subtitle ? (
                  <DialogDescription className="mt-0.5 text-sm text-text-secondary">
                    {subtitle}
                  </DialogDescription>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {badge}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onClose}
                  aria-label="Close panel"
                  className="cursor-pointer rounded-none text-text-secondary hover:text-text-primary"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6">{children}</div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
