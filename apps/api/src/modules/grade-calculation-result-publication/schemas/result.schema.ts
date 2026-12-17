import { z } from "zod";
import { GRADING_LIMITS } from "../constants/grading.constants.js";

function createComponentMarkSchema(label: string, max: number) {
  return z
    .number({
      error: (issue) =>
        issue.input === undefined || issue.input === null
          ? `${label} mark is required`
          : `${label} mark must be a valid finite number`,
    })
    .finite({ message: `${label} mark must be a finite number` })
    .min(GRADING_LIMITS.MIN_MARK, {
      message: `${label} mark must be at least ${GRADING_LIMITS.MIN_MARK}`,
    })
    .max(max, {
      message: `${label} mark cannot exceed ${max}`,
    });
}

/**
 * Validates the four official grading components.
 * Strips unknown properties (including any client-supplied `total`)
 * so caller-provided totals can never override server calculation.
 */
export const gradeCalculationInputSchema = z.object({
  documentation: createComponentMarkSchema(
    "Documentation",
    GRADING_LIMITS.DOCUMENTATION_MAX,
  ),
  implementation: createComponentMarkSchema(
    "Implementation",
    GRADING_LIMITS.IMPLEMENTATION_MAX,
  ),
  proposal: createComponentMarkSchema("Proposal", GRADING_LIMITS.PROPOSAL_MAX),
  individual: createComponentMarkSchema(
    "Individual",
    GRADING_LIMITS.INDIVIDUAL_MAX,
  ),
});

export type GradeCalculationInputSchema = z.infer<
  typeof gradeCalculationInputSchema
>;
