export type GradingComponentKey =
  | "documentation"
  | "implementation"
  | "proposal"
  | "individual";

export interface GradePreviewFormValues {
  documentation: string;
  implementation: string;
  proposal: string;
  individual: string;
}

export interface GradeCalculationValues {
  documentation: number;
  implementation: number;
  proposal: number;
  individual: number;
  total: number;
}
