import { z } from "zod";
import { GRADING_LIMITS } from "../constants/grading.constants";

function createComponentFieldSchema(
  label: string,
  max: number,
  numericPattern = /^-?\d+(\.\d+)?$/,
) {
  return z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, {
      message: `${label} mark is required`,
    })
    .refine((val) => numericPattern.test(val), {
      message: `${label} mark must be a valid number`,
    })
    .transform((val) => Number(val))
    .refine((num) => Number.isFinite(num), {
      message: `${label} mark must be a finite number`,
    })
    .refine((num) => num >= GRADING_LIMITS.MIN_MARK, {
      message: `${label} mark must be at least ${GRADING_LIMITS.MIN_MARK}`,
    })
    .refine((num) => num <= max, {
      message: `${label} mark cannot exceed ${max}`,
    });
}

const individualPreviewSchema = createComponentFieldSchema("Individual", GRADING_LIMITS.INDIVIDUAL_MAX);

export const individualMarkSchema = createComponentFieldSchema(
  "Individual",
  GRADING_LIMITS.INDIVIDUAL_MAX,
  /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i,
);

export const gradePreviewFormSchema = z.object({
  documentation: createComponentFieldSchema(
    "Documentation",
    GRADING_LIMITS.DOCUMENTATION_MAX,
  ),
  implementation: createComponentFieldSchema(
    "Implementation",
    GRADING_LIMITS.IMPLEMENTATION_MAX,
  ),
  proposal: createComponentFieldSchema("Proposal", GRADING_LIMITS.PROPOSAL_MAX),
  individual: individualPreviewSchema,
});

export type GradePreviewFormOutput = z.infer<typeof gradePreviewFormSchema>;
