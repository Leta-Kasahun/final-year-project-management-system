import type { LucideIcon } from "lucide-react";
import {
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Users,
  UsersRound,
} from "lucide-react";
import { USER_ROLES, type UserRole } from "./roles";
import { ROUTES } from "./routes";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
  exact?: boolean;
}

const ALL_ROLES: UserRole[] = [
  USER_ROLES.SUPER_ADMIN,
  USER_ROLES.DEPARTMENT_HEAD,
  USER_ROLES.STUDENT,
  USER_ROLES.ADVISOR,
  USER_ROLES.EXAMINER_COMMITTEE,
  USER_ROLES.PROPOSAL_COMMITTEE,
];

const ADMIN_AND_DEPARTMENT_HEAD: UserRole[] = [
  USER_ROLES.SUPER_ADMIN,
  USER_ROLES.DEPARTMENT_HEAD,
];

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: ROUTES.DASHBOARD.ROOT,
    icon: LayoutDashboard,
    roles: ALL_ROLES,
  },
  {
    label: "User Management",
    href: ROUTES.USERS,
    icon: Users,
    roles: [USER_ROLES.SUPER_ADMIN],
  },
  {
    label: "Student Provisioning",
    href: ROUTES.PROVISIONING,
    icon: FileSpreadsheet,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
  },
  {
    label: "Department Overview",
    href: ROUTES.REPORTING.DEPARTMENT_OVERVIEW,
    icon: LayoutDashboard,
    roles: ADMIN_AND_DEPARTMENT_HEAD,
    exact: true,
  },
  {
    label: "Group Progress",
    href: ROUTES.REPORTING.GROUP_PROGRESS,
    icon: FolderKanban,
    roles: [
      ...ADMIN_AND_DEPARTMENT_HEAD,
      USER_ROLES.ADVISOR,
    ],
  },
  {
    label: "Student Performance",
    href: ROUTES.REPORTING.STUDENT_PERFORMANCE,
    icon: GraduationCap,
    roles: [
      ...ADMIN_AND_DEPARTMENT_HEAD,
      USER_ROLES.ADVISOR,
      USER_ROLES.STUDENT,
    ],
  },
  {
    label: "Advisor Workload",
    href: ROUTES.REPORTING.ADVISOR_WORKLOAD,
    icon: UsersRound,
    roles: [...ADMIN_AND_DEPARTMENT_HEAD, USER_ROLES.ADVISOR],
  },
  {
    label: "Submissions & Approvals",
    href: ROUTES.REPORTING.SUBMISSIONS_AND_APPROVALS,
    icon: FileCheck2,
    roles: [
      ...ADMIN_AND_DEPARTMENT_HEAD,
      USER_ROLES.EXAMINER_COMMITTEE,
      USER_ROLES.PROPOSAL_COMMITTEE,
    ],
  },
];
