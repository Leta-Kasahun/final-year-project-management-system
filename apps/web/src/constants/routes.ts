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
  USERS: "/dashboard/users",
  PROVISIONING: "/dashboard/provisioning",
  REPORTING: {
    DEPARTMENT_OVERVIEW: "/dashboard/reports",
    GROUP_PROGRESS: "/dashboard/reports/group-progress",
    STUDENT_PERFORMANCE: "/dashboard/reports/student-performance",
    ADVISOR_WORKLOAD: "/dashboard/reports/advisor-workload",
    SUBMISSIONS_AND_APPROVALS: "/dashboard/reports/submissions",
  },
  PROFILE: "/dashboard/profile",
  SETTINGS: "/dashboard/settings",
} as const;

export const ROLE_HOME_ROUTE: Record<UserRole, string> = {
  [USER_ROLES.SUPER_ADMIN]: ROUTES.DASHBOARD.ADMIN,
  [USER_ROLES.DEPARTMENT_HEAD]: ROUTES.DASHBOARD.DEPARTMENT_HEAD,
  [USER_ROLES.STUDENT]: ROUTES.DASHBOARD.STUDENT,
  [USER_ROLES.ADVISOR]: ROUTES.DASHBOARD.ADVISOR,
  [USER_ROLES.EXAMINER_COMMITTEE]: ROUTES.DASHBOARD.EXAMINER,
  [USER_ROLES.PROPOSAL_COMMITTEE]: ROUTES.DASHBOARD.PROPOSAL,
};
