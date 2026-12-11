"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GRADING_COMPONENTS, GRADING_LIMITS } from "../constants/grading.constants";
import type { GradeCalculationValues } from "../types/grading.types";

interface GradeBreakdownProps {
  grades: GradeCalculationValues;
  title?: string;
}

export function GradeBreakdown({
  grades,
  title = "Grade Breakdown",
}: GradeBreakdownProps) {
  return (
    <Card className="rounded-none border-[#E2E8F0] bg-white shadow-none">
      <CardHeader className="border-b border-[#E2E8F0] pb-3">
        <CardTitle className="text-base font-semibold text-[#0F172A]">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GRADING_COMPONENTS.map((component) => (
            <div
              key={component.key}
              className="border border-[#E2E8F0] bg-[#F2F2F2] p-3"
            >
              <p className="text-xs font-medium text-[#64748B]">
                {component.label}
              </p>
              <p className="mt-1 text-lg font-semibold text-[#0F172A]">
                {grades[component.key]}{" "}
                <span className="text-sm font-normal text-[#64748B]">
                  / {component.max}
                </span>
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border border-[#E2E8F0] bg-[#EAF7FE] px-4 py-3">
          <span className="text-sm font-semibold text-[#3A5578]">
            Total Project Mark
          </span>
          <span className="text-xl font-bold text-[#0F172A]">
            {grades.total}{" "}
            <span className="text-sm font-normal text-[#64748B]">
              / {GRADING_LIMITS.TOTAL_MAX}
            </span>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
