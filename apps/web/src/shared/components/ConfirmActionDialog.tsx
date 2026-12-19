"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LoadingButton } from "./LoadingButton";

export interface ConfirmActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  consequence?: string | undefined;
  confirmLabel: string;
  cancelLabel?: string | undefined;
  loadingText?: string | undefined;
  isLoading?: boolean | undefined;
  confirmDisabled?: boolean | undefined;
  destructive?: boolean | undefined;
  onConfirm: () => void;
  children?: ReactNode | undefined;
}

export function ConfirmActionDialog({
  open,
  onOpenChange,
  title,
  description,
  consequence,
  confirmLabel,
  cancelLabel = "Cancel",
  loadingText = "Processing...",
  isLoading = false,
  confirmDisabled = false,
  destructive = false,
  onConfirm,
  children,
}: ConfirmActionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {consequence && (
          <p className="border-l-2 border-border-default bg-bg-main px-3 py-2 text-sm text-text-body">
            {consequence}
          </p>
        )}
        {children}
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-none"
            disabled={isLoading}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <LoadingButton
            type="button"
            variant={destructive ? "destructive" : "default"}
            className="rounded-none"
            isLoading={isLoading}
            loadingText={loadingText}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
