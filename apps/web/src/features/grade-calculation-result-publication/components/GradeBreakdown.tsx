"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { GRADING_COMPONENTS, GRADING_LIMITS } from "../constants/grading.constants";
import type { GradeCalculationValues } from "../types/grading.types";
import { formatMark } from "../utils/result-display";

interface GradeBreakdownProps {
  grades: Record<keyof GradeCalculationValues, number | null>;
  title?: string;
  totalLabel?: string;
}

export function GradeBreakdown({
  grades,
  title = "Grade Breakdown",
  totalLabel = "Total Project Mark",
}: GradeBreakdownProps) {
  const incomplete = GRADING_COMPONENTS.some(({ key }) => grades[key] === null);

  return (
    <Card className="rounded-none border border-border-default bg-bg-surface shadow-none ring-0">
      <CardHeader className="border-b border-border-default pb-3">
        <h3 className="text-base font-semibold text-text-primary">
          {title}
        </h3>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GRADING_COMPONENTS.map((component) => (
            <div key={component.key} className="border border-border-default bg-bg-main p-3">
              <p className="text-sm text-text-body">{component.label}</p>
              <p className="mt-1 text-lg font-semibold text-text-primary">
                {formatMark(grades[component.key], component.max)}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-border-default bg-bg-active px-4 py-3">
          <span className="text-sm font-semibold text-accent">{totalLabel}</span>
          <span className="font-semibold text-text-primary">
            {incomplete
              ? "Incomplete"
              : grades.total === null
                ? "Pending validation"
                : formatMark(grades.total, GRADING_LIMITS.TOTAL_MAX)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
