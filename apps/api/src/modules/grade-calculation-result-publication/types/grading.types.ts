import type { GradeCalculationInputSchema } from "../schemas/result.schema.js";

export type GradingComponentKey =
  | "documentation"
  | "implementation"
  | "proposal"
  | "individual";

export type GradeCalculationInput = GradeCalculationInputSchema;

export interface GradeCalculationResult {
  documentation: number;
  implementation: number;
  proposal: number;
  individual: number;
  total: number;
}
