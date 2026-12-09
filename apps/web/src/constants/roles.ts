export const USER_ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  DEPARTMENT_HEAD: "DEPARTMENT_HEAD",
  STUDENT: "STUDENT",
  ADVISOR: "ADVISOR",
  EXAMINER_COMMITTEE: "EXAMINER_COMMITTEE",
  PROPOSAL_COMMITTEE: "PROPOSAL_COMMITTEE",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Admin",
  DEPARTMENT_HEAD: "Department Head",
  STUDENT: "Student",
  ADVISOR: "Advisor",
  EXAMINER_COMMITTEE: "Examiner Committee",
  PROPOSAL_COMMITTEE: "Proposal Committee",
};
