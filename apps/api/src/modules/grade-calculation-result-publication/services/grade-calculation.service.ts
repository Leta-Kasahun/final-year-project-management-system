import { ValidationError } from "../../../shared/exceptions/index.js";
import { GRADING_LIMITS } from "../constants/grading.constants.js";
import { gradeCalculationInputSchema } from "../schemas/result.schema.js";
import type { GradeCalculationResult } from "../types/grading.types.js";

/**
 * Sums component marks without introducing IEEE-754 floating-point artifacts
 * (e.g. 0.1 + 0.2 -> 0.30000000000000004) while preserving provisional
 * decimal inputs until departmental precision rules are finalized.
 */
function sumPrecisionSafe(values: readonly number[]): number {
  const rawSum = values.reduce((acc, value) => acc + value, 0);
  return Number(rawSum.toFixed(6));
}

/**
 * Pure, deterministic grade calculation service.
 * Validates all four grading components, ignores any caller-supplied total,
 * and computes the authoritative total out of 100.
 */
export function calculateFinalGrade(input: unknown): GradeCalculationResult {
  const parsed = gradeCalculationInputSchema.safeParse(input);

  if (!parsed.success) {
    throw new ValidationError("Invalid grading component values", [
      parsed.error.flatten().fieldErrors,
    ]);
  }

  const { documentation, implementation, proposal, individual } = parsed.data;
  const total = sumPrecisionSafe([
    documentation,
    implementation,
    proposal,
    individual,
  ]);

  if (total < GRADING_LIMITS.MIN_MARK || total > GRADING_LIMITS.TOTAL_MAX) {
    throw new ValidationError(
      `Calculated total mark (${total}) must be between ${GRADING_LIMITS.MIN_MARK} and ${GRADING_LIMITS.TOTAL_MAX}`,
    );
  }

  return {
    documentation,
    implementation,
    proposal,
    individual,
    total,
  };
}
