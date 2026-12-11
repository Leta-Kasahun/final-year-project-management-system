"use client";

import { Input } from "@/components/ui/input";
import { FormField } from "@/shared/components/FormField";
import { cn } from "@/lib";

interface GradeComponentFieldProps {
  id: string;
  label: string;
  value: string;
  max: number;
  error?: string | undefined;
  disabled?: boolean;
  readOnly?: boolean;
  onChange: (value: string) => void;
}

export function GradeComponentField({
  id,
  label,
  value,
  max,
  error,
  disabled = false,
  readOnly = false,
  onChange,
}: GradeComponentFieldProps) {
  return (
    <FormField
      label={`${label} (Max ${max})`}
      htmlFor={id}
      required
      error={error}
      hint={`Enter a mark between 0 and ${max}`}
    >
      <Input
        id={id}
        name={id}
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        step="any"
        value={value}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={Boolean(error)}
        placeholder={`0 – ${max}`}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "rounded-none border-[#E2E8F0] bg-white text-[#0F172A] focus-visible:ring-[#48B5E8]",
          error && "border-[#DC2626] focus-visible:ring-[#DC2626]",
        )}
      />
    </FormField>
  );
}
