import type { WeeklyReport } from "../../../generated/prisma/client.js";
import { BadRequestError } from "../../../shared/index.js";
import { isRatingValid, weeklyRatingScale } from "../config/rating.config.js";

const REQUIRED_REPORT_FIELDS = [
  ["accomplishments", "Group accomplishments"],
  ["incompleteWork", "Incomplete work"],
  ["challenges", "Challenges"],
  ["recommendations", "Recommendations"],
  ["overallAssessment", "Overall group assessment"],
] as const;

export interface EvaluationCompletenessInput {
  readonly studentId: string;
  readonly feedback: string;
  readonly rating: number | null;
}

export interface ReportCompletenessInput {
  readonly report: Pick<
    WeeklyReport,
    | "accomplishments"
    | "incompleteWork"
    | "challenges"
    | "recommendations"
    | "overallAssessment"
  >;
  readonly activeStudentIds: readonly string[];
  readonly evaluations: readonly EvaluationCompletenessInput[];
}

export function collectIncompleteReportReasons(
  input: ReportCompletenessInput,
): string[] {
  const reasons: string[] = [];

  for (const [field, label] of REQUIRED_REPORT_FIELDS) {
    if (!input.report[field]?.trim()) {
      reasons.push(`${label} is required`);
    }
  }

  if (input.activeStudentIds.length === 0) {
    reasons.push("The group has no active students to evaluate");
  }

  const evaluationByStudent = new Map(
    input.evaluations.map((evaluation) => [evaluation.studentId, evaluation]),
  );

  for (const studentId of input.activeStudentIds) {
    const evaluation = evaluationByStudent.get(studentId);
    if (!evaluation) {
      reasons.push("Every active group member must have an evaluation");
      break;
    }
    if (!evaluation.feedback.trim()) {
      reasons.push("Every student evaluation must include feedback");
      break;
    }
    if (weeklyRatingScale.enabled && !isRatingValid(evaluation.rating)) {
      const range =
        weeklyRatingScale.min !== null && weeklyRatingScale.max !== null
          ? ` between ${weeklyRatingScale.min} and ${weeklyRatingScale.max}`
          : "";
      reasons.push(`Every student rating must be${range}`);
      break;
    }
  }

  if (evaluationByStudent.size !== input.activeStudentIds.length) {
    reasons.push(
      "Evaluations must match the active group membership exactly",
    );
  }

  return [...new Set(reasons)];
}

export function assertReportComplete(input: ReportCompletenessInput): void {
  const reasons = collectIncompleteReportReasons(input);
  if (reasons.length > 0) {
    throw new BadRequestError(
      `Weekly report is incomplete: ${reasons.join("; ")}`,
    );
  }
}
