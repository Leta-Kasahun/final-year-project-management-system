"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GRADING_COMPONENTS } from "../constants/grading.constants";
import { gradePreviewFormSchema } from "../schemas/result.schema";
import type {
  GradePreviewFormValues,
  GradingComponentKey,
} from "../types/grading.types";
import { GradeComponentField } from "./GradeComponentField";
import { GradeTotalPreview } from "./GradeTotalPreview";

const INITIAL_VALUES: GradePreviewFormValues = {
  documentation: "",
  implementation: "",
  proposal: "",
  individual: "",
};

export function GradePreviewForm() {
  const [values, setValues] = useState<GradePreviewFormValues>(INITIAL_VALUES);

  const validation = useMemo(() => {
    const parsed = gradePreviewFormSchema.safeParse(values);
    if (parsed.success) {
      const { documentation, implementation, proposal, individual } =
        parsed.data;
      const total = Number(
        (documentation + implementation + proposal + individual).toFixed(6),
      );
      return {
        isComplete: true,
        hasErrors: false,
        total,
        fieldErrors: {} as Partial<Record<GradingComponentKey, string>>,
      };
    }

    const flatErrors = parsed.error.flatten().fieldErrors;
    const fieldErrors: Partial<Record<GradingComponentKey, string>> = {};
    let hasNonEmptyError = false;

    for (const component of GRADING_COMPONENTS) {
      const key = component.key;
      const rawValue = values[key].trim();
      const firstError = flatErrors[key]?.[0];
      if (rawValue.length > 0 && firstError) {
        fieldErrors[key] = firstError;
        hasNonEmptyError = true;
      }
    }

    return {
      isComplete: false,
      hasErrors: hasNonEmptyError,
      total: null,
      fieldErrors,
    };
  }, [values]);

  const handleFieldChange = (key: GradingComponentKey, nextValue: string) => {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
  };

  return (
    <Card className="rounded-none border-[#E2E8F0] bg-white shadow-none">
      <CardHeader className="border-b border-[#E2E8F0] pb-3">
        <CardTitle className="text-base font-semibold text-[#0F172A]">
          Grade Calculation Preview
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 pt-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {GRADING_COMPONENTS.map((component) => (
            <GradeComponentField
              key={component.key}
              id={`grade-${component.key}`}
              label={component.label}
              value={values[component.key]}
              max={component.max}
              error={validation.fieldErrors[component.key]}
              onChange={(val) => handleFieldChange(component.key, val)}
            />
          ))}
        </div>

        <GradeTotalPreview
          total={validation.total}
          isComplete={validation.isComplete}
          hasErrors={validation.hasErrors}
        />

        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="rounded-none border-[#E2E8F0] text-[#334155] hover:bg-[#F2F2F2]"
          >
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
