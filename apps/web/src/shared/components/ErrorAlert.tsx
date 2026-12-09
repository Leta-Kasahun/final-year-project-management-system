"use client";

import { AlertCircle, X } from "lucide-react";
import { cn } from "@/lib";
import { getFriendlyErrorMessage } from "@/shared/utils";

interface ErrorAlertProps {
  error: unknown;
  title?: string;
  onDismiss?: () => void;
  className?: string;
}

export function ErrorAlert({
  error,
  title = "Action could not be completed",
  onDismiss,
  className,
}: ErrorAlertProps) {
  if (!error) return null;

  const message = getFriendlyErrorMessage(error);

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]",
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#DC2626]" />
      <div className="flex-1 space-y-0.5">
        <p className="font-medium text-[#B91C1C]">{title}</p>
        <p className="text-sm text-[#DC2626]">{message}</p>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="shrink-0 p-0.5 text-[#DC2626] hover:text-[#B91C1C]"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
