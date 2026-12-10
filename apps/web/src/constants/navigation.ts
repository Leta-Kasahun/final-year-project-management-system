
import type { LucideIcon } from "lucide-react";
import {
  FileSpreadsheet,
  LayoutDashboard,
  Users,
  CalendarDays,
  FolderKanban,
  UserRoundCheck,
} from "lucide-react";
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
    label: "Academic Cycles",
    href: ROUTES.ACADEMIC_CYCLES,
    icon: CalendarDays,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
  },
  {
    label: "Project Groups",
    href: ROUTES.ACADEMIC_GROUPS,
    icon: FolderKanban,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
  },
  {
    label: "My Groups",
    href: ROUTES.MY_GROUPS,
    icon: UserRoundCheck,
    roles: [USER_ROLES.STUDENT, USER_ROLES.ADVISOR],
  },
];
