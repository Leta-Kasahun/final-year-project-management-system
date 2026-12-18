"use client";

import { ChevronDown, ChevronUp, Eye, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib";
import { LoadingButton } from "@/shared/components";
import type { DraftSlotFormState } from "../utils";
import { TitlePdfActions } from "./TitlePdfActions";
import { getSlotReadiness } from "./TitleSlotCard";

interface TitlePreviewStepProps {
  slots: readonly DraftSlotFormState[];
  readyCount: number;
  roundNumber: number;
  isOpen: boolean;
  canSubmit: boolean;
  isSubmitting: boolean;
  onToggle: () => void;
  onEditSlot: (slotIndex: 1 | 2 | 3) => void;
  onSubmitRound: () => void;
}

export function TitlePreviewStep({
  slots,
  readyCount,
  roundNumber,
  isOpen,
  canSubmit,
  isSubmitting,
  onToggle,
  onEditSlot,
  onSubmitRound,
}: TitlePreviewStepProps) {
  return (
    <section className="border border-border-default bg-bg-surface">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-3 bg-secondary px-4 py-3 text-left transition-colors hover:bg-bg-hover"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center border border-border-default bg-bg-surface text-xs font-semibold text-text-primary">
            4
          </span>
          <div className="min-w-0">
            <span className="text-sm font-semibold text-text-primary">
              Preview &amp; Submit Round {roundNumber}
            </span>
            <span className="ml-2 text-sm text-text-secondary">
              — Review all 3 options before final submission
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              "rounded-none font-medium",
              readyCount === 3
                ? "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]"
                : "border-border-default bg-bg-surface text-text-secondary",
            )}
          >
            {readyCount} / 3 Ready
          </Badge>
          {isOpen ? (
            <ChevronUp className="size-4 text-text-secondary" />
          ) : (
            <ChevronDown className="size-4 text-text-secondary" />
          )}
        </div>
      </button>

      {isOpen ? (
        <div className="space-y-4 border-t border-border-default p-4">
          <div className="divide-y divide-border-default border border-border-default">
            {slots.map((slot) => {
              const readiness = getSlotReadiness(slot);
              return (
                <div
                  key={slot.slotIndex}
                  className="flex flex-col gap-3 p-4 lg:flex-row lg:items-start lg:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase text-text-secondary">
                        Option {slot.slotIndex}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-none font-medium",
                          readiness.className,
                        )}
                      >
                        {readiness.label}
                      </Badge>
                      {canSubmit ? (
                        <button
                          type="button"
                          onClick={() => onEditSlot(slot.slotIndex)}
                          className="cursor-pointer text-xs font-medium text-[#279FD8] hover:underline"
                        >
                          Edit
                        </button>
                      ) : null}
                    </div>

                    <p className="text-sm font-semibold text-text-primary">
                      {slot.title.trim() || "No title entered yet"}
                    </p>
                    <p className="text-sm text-text-body">
                      {slot.description.trim() || "No description entered yet"}
                    </p>
                  </div>

                  <div className="shrink-0 lg:w-80">
                    <TitlePdfActions
                      titleId={slot.id}
                      fileName={slot.fileName}
                      fileSizeBytes={slot.fileSizeBytes}
                      hasFile={slot.hasFile}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {canSubmit ? (
            <div className="flex flex-col gap-3 border-t border-border-default pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-text-secondary">
                {readyCount === 3
                  ? "All 3 distinct options and PDFs are ready for Examiner Committee review."
                  : "Complete all 3 title options (title, description, and PDF) before submitting."}
              </p>

              <LoadingButton
                type="button"
                isLoading={isSubmitting}
                loadingText="Submitting round..."
                onClick={onSubmitRound}
                className="h-10 bg-brand-primary px-5 text-white hover:bg-brand-hover"
              >
                <Send className="size-4" />
                <span>Submit 3 Titles for Examination</span>
              </LoadingButton>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export function PreviewRoundButton({ onClick }: { onClick: () => void }) {
  return (
    <LoadingButton
      type="button"
      variant="outline"
      onClick={onClick}
      className="h-10 border-border-default px-4 text-text-primary hover:bg-bg-hover"
    >
      <Eye className="size-4" />
      <span>Preview</span>
    </LoadingButton>
  );
}
