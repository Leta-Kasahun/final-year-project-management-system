import { USER_ROLES, type UserRole } from "./roles";

export const ROUTES = {
  HOME: "/",
  AUTH: {
    LOGIN: "/login",
    FIRST_LOGIN_SETUP: "/first-login-setup",
    CHANGE_PASSWORD: "/change-password",
  },
  DASHBOARD: {
    ROOT: "/dashboard",
    ADMIN: "/dashboard/admin",
    DEPARTMENT_HEAD: "/dashboard/department-head",
    STUDENT: "/dashboard/student",
    ADVISOR: "/dashboard/advisor",
    EXAMINER: "/dashboard/examiner",
    PROPOSAL: "/dashboard/proposal",
  },
  RESULTS: {
    ADVISOR_EVALUATIONS: "/dashboard/advisor/evaluations",
    DEPARTMENT_HEAD_EVALUATIONS: "/dashboard/department-head/advisor-evaluations",
    EXAMINER: "/dashboard/examiner/results",
    DEPARTMENT_HEAD: "/dashboard/department-head/results",
    STUDENT: "/dashboard/student/results",
  },
  APPEALS: {
    STUDENT: "/dashboard/student/appeals",
    DEPARTMENT_HEAD: "/dashboard/department-head/appeals",
    EXAMINER: "/dashboard/examiner/appeals",
    ADVISOR: "/dashboard/advisor/appeals",
  },
  USERS: "/dashboard/users",
  PROVISIONING: "/dashboard/provisioning",
  AUDIT_LOGS: "/dashboard/audit-logs",
  REPORTING: {
    DEPARTMENT_OVERVIEW: "/dashboard/reports",
    GROUP_PROGRESS: "/dashboard/reports/group-progress",
    STUDENT_PERFORMANCE: "/dashboard/reports/student-performance",
    ADVISOR_WORKLOAD: "/dashboard/reports/advisor-workload",
    SUBMISSIONS_AND_APPROVALS: "/dashboard/reports/submissions",
  },
  PROPOSALS: {
    ROOT: "/dashboard/proposals",
    MY_PROPOSAL: "/dashboard/proposals/my-proposal",
    REVIEW: "/dashboard/proposals/review",
  },
  PROFILE: "/dashboard/profile",
  SETTINGS: "/dashboard/settings",
  ACADEMIC_CYCLES: "/dashboard/academic/cycles",
  ACADEMIC_GROUPS: "/dashboard/academic/groups",
  MY_GROUPS: "/dashboard/my-groups",
  STUDENT_TITLES: "/dashboard/student/titles",
  EXAMINER_TITLES: "/dashboard/examiner/titles",
  EXAMINER_DEFENSE: "/dashboard/examiner/defense",
  TITLE_MONITORING: "/dashboard/academic/titles",
  DEFENSE_MONITORING: "/dashboard/academic/defense",
  WORKSPACE: {
    ROOT: "/dashboard/workspace",
    ACADEMIC_MONITORING: "/dashboard/academic/workspace",
    ADVISOR: "/dashboard/advisor/workspace",
  },
  TASKS: "/dashboard/tasks",
  SUPERVISION: "/dashboard/supervision",
} as const;

export const ROLE_HOME_ROUTE: Record<UserRole, string> = {
  [USER_ROLES.SUPER_ADMIN]: ROUTES.DASHBOARD.ADMIN,
  [USER_ROLES.DEPARTMENT_HEAD]: ROUTES.DASHBOARD.DEPARTMENT_HEAD,
  [USER_ROLES.STUDENT]: ROUTES.DASHBOARD.STUDENT,
  [USER_ROLES.ADVISOR]: ROUTES.DASHBOARD.ADVISOR,
  [USER_ROLES.EXAMINER_COMMITTEE]: ROUTES.DASHBOARD.EXAMINER,
  [USER_ROLES.PROPOSAL_COMMITTEE]: ROUTES.DASHBOARD.PROPOSAL,
};
