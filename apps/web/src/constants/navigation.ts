import type { LucideIcon } from "lucide-react";
import { FileSpreadsheet, FileText, LayoutDashboard, Users } from "lucide-react";
import { USER_ROLES, type UserRole } from "./roles";
import { ROUTES } from "./routes";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
}

const ALL_ROLES: UserRole[] = [
  USER_ROLES.SUPER_ADMIN,
  USER_ROLES.DEPARTMENT_HEAD,
  USER_ROLES.STUDENT,
  USER_ROLES.ADVISOR,
  USER_ROLES.EXAMINER_COMMITTEE,
  USER_ROLES.PROPOSAL_COMMITTEE,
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
    label: "My Proposal",
    href: ROUTES.PROPOSALS.MY_PROPOSAL,
    icon: FileText,
    roles: [USER_ROLES.STUDENT],
  },
  {
    label: "Proposal Review",
    href: ROUTES.PROPOSALS.REVIEW,
    icon: FileText,
    roles: [USER_ROLES.PROPOSAL_COMMITTEE],
  },
];
