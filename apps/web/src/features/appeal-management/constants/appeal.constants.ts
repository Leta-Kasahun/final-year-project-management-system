import type {
  AppealAdvisorCriterion,
  AppealComponentType,
  AppealCorrectionStatus,
  AppealStatus,
} from "../types/appeal.types";

export const APPEAL_MAX_FILES_TOTAL = 5;
export const APPEAL_MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024;
export const APPEAL_ACCEPTED_EXTENSIONS = ".pdf,.jpg,.jpeg,.png";

export const APPEAL_COMPONENT_OPTIONS: ReadonlyArray<{
  type: AppealComponentType;
  label: string;
  maxMark: number;
}> = [
  { type: "DOCUMENTATION", label: "Documentation", maxMark: 30 },
  { type: "IMPLEMENTATION", label: "Implementation", maxMark: 30 },
  { type: "PROPOSAL", label: "Proposal", maxMark: 20 },
  { type: "ADVISOR_EVALUATION", label: "Advisor Evaluation", maxMark: 20 },
];

export const APPEAL_COMPONENT_LABELS: Record<AppealComponentType, string> = {
  DOCUMENTATION: "Documentation (30)",
  IMPLEMENTATION: "Implementation (30)",
  PROPOSAL: "Proposal (20)",
  ADVISOR_EVALUATION: "Advisor Evaluation (20)",
};

export const ADVISOR_CRITERIA_OPTIONS: ReadonlyArray<{
  code: AppealAdvisorCriterion;
  label: string;
  max: number;
}> = [
  { code: "CP1", label: "CP1", max: 3 },
  { code: "CP2", label: "CP2", max: 3 },
  { code: "CP3", label: "CP3", max: 4 },
  { code: "CP4", label: "CP4", max: 4 },
  { code: "CP5", label: "CP5", max: 3 },
  { code: "CP6", label: "CP6", max: 3 },
];

export const APPEAL_STATUS_LABELS: Record<AppealStatus, string> = {
  SUBMITTED: "Submitted",
  RETURNED_FOR_INFORMATION: "Returned for Info",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  PARTIALLY_APPROVED: "Partially Approved",
  REJECTED: "Rejected",
  CLOSED: "Closed",
};

export const APPEAL_CORRECTION_LABELS: Record<AppealCorrectionStatus, string> = {
  NOT_REQUIRED: "Not Required",
  PENDING: "Correction Pending",
  COMPLETED: "Corrected in M10",
  FAILED: "Correction Failed",
};

export const APPEAL_STATUS_FILTER_OPTIONS = [
  { value: "SUBMITTED", label: "Submitted" },
  { value: "RETURNED_FOR_INFORMATION", label: "Returned for Info" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "PARTIALLY_APPROVED", label: "Partially Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CLOSED", label: "Closed" },
];
