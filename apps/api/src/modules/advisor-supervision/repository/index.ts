export { advisorQueryRepository } from "./advisor-query.repository.js";
export { advisorFeedbackRepository } from "./advisor-feedback.repository.js";
export { departmentQueryRepository } from "./department-query.repository.js";
export {
  weeklyReportRepository,
  type EvaluationUpsertData,
} from "./weekly-report.repository.js";
export type {
  SupervisionEvaluationRecord,
  SupervisionFeedbackRecord,
  SupervisionGroupRecord,
  SupervisionProposalRecord,
  SupervisionReportDetailRecord,
  SupervisionReportSummaryRecord,
  SupervisionTaskRecord,
} from "./supervision.selects.js";
