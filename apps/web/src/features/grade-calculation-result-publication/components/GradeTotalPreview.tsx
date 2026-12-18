"use client";

import { GRADING_LIMITS } from "../constants/grading.constants";

interface GradeTotalPreviewProps {
  total: number | null;
  isComplete: boolean;
  hasErrors: boolean;
}

export function GradeTotalPreview({
  total,
  isComplete,
  hasErrors,
}: GradeTotalPreviewProps) {
  const isValidPreview = isComplete && !hasErrors && total !== null;

  return (
    <div
      className="border border-[#E2E8F0] bg-[#F2F2F2] p-4"
      aria-live="polite"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#3A5578]">
            Calculated Total Preview (Unofficial)
          </p>
          <p className="text-xs text-[#64748B]">
            Authoritative calculation is performed by the backend upon submission.
          </p>
        </div>

        {isValidPreview ? (
          <p className="text-2xl font-bold text-[#0F172A]">
            {total}{" "}
            <span className="text-sm font-normal text-[#64748B]">
              / {GRADING_LIMITS.TOTAL_MAX}
            </span>
          </p>
        ) : (
          <p className="text-sm font-medium text-[#DC2626]">
            {hasErrors
              ? "Fix validation errors to preview total"
              : "Enter all four component marks to preview total"}
          </p>
        )}
      </div>
    </div>
  );
}
