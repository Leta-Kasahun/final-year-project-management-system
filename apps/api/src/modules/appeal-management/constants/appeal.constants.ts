import {
  AppealAdvisorCriterion,
  AppealComponentType,
} from "../../../generated/prisma/client.js";
import { GRADING_LIMITS } from "../../grade-calculation-result-publication/constants/grading.constants.js";
import { ADVISOR_EVALUATION_CRITERIA_MAX } from "../../grade-calculation-result-publication/types/advisor-evaluation.types.js";

export const APPEAL_DEADLINE_CALENDAR_DAYS = 7;
export const APPEAL_MAX_FILES_TOTAL = 5;
export const APPEAL_MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024;
export const APPEAL_ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

export const APPEAL_COMPONENT_MAX_MARK: Record<AppealComponentType, number> = {
  [AppealComponentType.DOCUMENTATION]: GRADING_LIMITS.DOCUMENTATION_MAX,
  [AppealComponentType.IMPLEMENTATION]: GRADING_LIMITS.IMPLEMENTATION_MAX,
  [AppealComponentType.PROPOSAL]: GRADING_LIMITS.PROPOSAL_MAX,
  [AppealComponentType.ADVISOR_EVALUATION]: GRADING_LIMITS.INDIVIDUAL_MAX,
};

export const APPEAL_COMPONENT_LABEL: Record<AppealComponentType, string> = {
  [AppealComponentType.DOCUMENTATION]: "Documentation",
  [AppealComponentType.IMPLEMENTATION]: "Implementation",
  [AppealComponentType.PROPOSAL]: "Proposal",
  [AppealComponentType.ADVISOR_EVALUATION]: "Advisor Evaluation",
};

export const ADVISOR_CRITERION_MAX_MAP: Record<AppealAdvisorCriterion, number> = {
  [AppealAdvisorCriterion.CP1]: ADVISOR_EVALUATION_CRITERIA_MAX.cp1,
  [AppealAdvisorCriterion.CP2]: ADVISOR_EVALUATION_CRITERIA_MAX.cp2,
  [AppealAdvisorCriterion.CP3]: ADVISOR_EVALUATION_CRITERIA_MAX.cp3,
  [AppealAdvisorCriterion.CP4]: ADVISOR_EVALUATION_CRITERIA_MAX.cp4,
  [AppealAdvisorCriterion.CP5]: ADVISOR_EVALUATION_CRITERIA_MAX.cp5,
  [AppealAdvisorCriterion.CP6]: ADVISOR_EVALUATION_CRITERIA_MAX.cp6,
};

export const ADVISOR_CRITERION_KEY_MAP = {
  [AppealAdvisorCriterion.CP1]: "cp1Mark",
  [AppealAdvisorCriterion.CP2]: "cp2Mark",
  [AppealAdvisorCriterion.CP3]: "cp3Mark",
  [AppealAdvisorCriterion.CP4]: "cp4Mark",
  [AppealAdvisorCriterion.CP5]: "cp5Mark",
  [AppealAdvisorCriterion.CP6]: "cp6Mark",
} as const;
