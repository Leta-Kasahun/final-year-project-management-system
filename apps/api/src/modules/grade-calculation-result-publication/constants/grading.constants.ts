export const GRADING_LIMITS = {
  MIN_MARK: 0,
  DOCUMENTATION_MAX: 30,
  IMPLEMENTATION_MAX: 30,
  PROPOSAL_MAX: 20,
  INDIVIDUAL_MAX: 20,
  TOTAL_MAX: 100,
} as const;

export const GRADING_COMPONENT_CONFIG = [
  {
    key: "documentation",
    label: "Documentation",
    min: GRADING_LIMITS.MIN_MARK,
    max: GRADING_LIMITS.DOCUMENTATION_MAX,
  },
  {
    key: "implementation",
    label: "Implementation",
    min: GRADING_LIMITS.MIN_MARK,
    max: GRADING_LIMITS.IMPLEMENTATION_MAX,
  },
  {
    key: "proposal",
    label: "Proposal",
    min: GRADING_LIMITS.MIN_MARK,
    max: GRADING_LIMITS.PROPOSAL_MAX,
  },
  {
    key: "individual",
    label: "Individual",
    min: GRADING_LIMITS.MIN_MARK,
    max: GRADING_LIMITS.INDIVIDUAL_MAX,
  },
] as const;
