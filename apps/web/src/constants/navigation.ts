
import type { LucideIcon } from "lucide-react";
import {
  FileCheck2,
  ClipboardList,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Users,
  UsersRound,
  FileText,
  CalendarDays,
  FolderOpen,
  UserRoundCheck,
  ClipboardCheck,
  ListChecks,
  CheckSquare,
  NotebookPen,
  Award,
} from "lucide-react";
import { USER_ROLES, type UserRole } from "./roles";
import { ROUTES } from "./routes";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
  exact?: boolean;
  requiresCompletedLogin?: boolean;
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
  {
    label: "Project Titles",
    href: ROUTES.STUDENT_TITLES,
    icon: FileText,
    roles: [USER_ROLES.STUDENT],
  },
  {
    label: "Title Examination",
    href: ROUTES.EXAMINER_TITLES,
    icon: ClipboardCheck,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
  },
  {
    label: "Title Monitoring",
    href: ROUTES.TITLE_MONITORING,
    icon: ListChecks,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
  },
  {
    label: "My Proposal",
    href: ROUTES.PROPOSALS.MY_PROPOSAL,
    icon: FileText,
    roles: [USER_ROLES.STUDENT],
    requiresCompletedLogin: true,
  },
  {
    label: "Proposal Review",
    href: ROUTES.PROPOSALS.REVIEW,
    icon: FileText,
    roles: [USER_ROLES.PROPOSAL_COMMITTEE, USER_ROLES.ADVISOR],
    requiresCompletedLogin: true,
  },
  {
    label: "Proposals",
    href: ROUTES.PROPOSALS.REVIEW,
    icon: FileText,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    requiresCompletedLogin: true,
  },
  {
    label: "Project Workspace",
    href: ROUTES.WORKSPACE.ROOT,
    icon: FolderOpen,
    roles: [USER_ROLES.STUDENT],
  },
  {
    label: "Group Workspace",
    href: ROUTES.WORKSPACE.ADVISOR,
    icon: FolderOpen,
    roles: [USER_ROLES.ADVISOR],
  },
  {
    label: "Workspace Monitoring",
    href: ROUTES.WORKSPACE.ACADEMIC_MONITORING,
    icon: FolderKanban,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
  },
  {
    label: "Task Planning",
    href: ROUTES.TASKS,
    icon: CheckSquare,
    roles: [
      USER_ROLES.STUDENT,
      USER_ROLES.ADVISOR,
      USER_ROLES.DEPARTMENT_HEAD,
    ],
  },
  {
    label: "Weekly Supervision",
    href: ROUTES.SUPERVISION,
    icon: NotebookPen,
    roles: [USER_ROLES.ADVISOR, USER_ROLES.DEPARTMENT_HEAD],
  },
  {
    label: "Final Defense & Grading",
    href: ROUTES.EXAMINER_DEFENSE,
    icon: Award,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
  },
  {
    label: "Defense Monitoring",
    href: ROUTES.DEFENSE_MONITORING,
    icon: Award,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
  },
  {
    label: "Result Management",
    href: ROUTES.RESULTS.EXAMINER,
    icon: ClipboardList,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
    requiresCompletedLogin: true,
  },
  {
    label: "Result Monitoring",
    href: ROUTES.RESULTS.DEPARTMENT_HEAD,
    icon: ClipboardList,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    requiresCompletedLogin: true,
  },
  {
    label: "My Results",
    href: ROUTES.RESULTS.STUDENT,
    icon: Award,
    roles: [USER_ROLES.STUDENT],
    requiresCompletedLogin: true,
  },
  {
    label: "Advisor Evaluations",
    href: ROUTES.RESULTS.ADVISOR_EVALUATIONS,
    icon: ClipboardCheck,
    roles: [USER_ROLES.ADVISOR],
    requiresCompletedLogin: true,
  },
  {
    label: "Advisor Evaluation Review",
    href: ROUTES.RESULTS.DEPARTMENT_HEAD_EVALUATIONS,
    icon: ClipboardCheck,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    requiresCompletedLogin: true,
  },
  {
    label: "Result Appeals",
    href: ROUTES.APPEALS.STUDENT,
    icon: FileText,
    roles: [USER_ROLES.STUDENT],
    requiresCompletedLogin: true,
  },
  {
    label: "Result Appeals",
    href: ROUTES.APPEALS.DEPARTMENT_HEAD,
    icon: FileText,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    requiresCompletedLogin: true,
  },
  {
    label: "Assigned Appeals",
    href: ROUTES.APPEALS.EXAMINER,
    icon: FileText,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
    requiresCompletedLogin: true,
  },
  {
    label: "Evaluation Appeals",
    href: ROUTES.APPEALS.ADVISOR,
    icon: FileText,
    roles: [USER_ROLES.ADVISOR],
    requiresCompletedLogin: true,
  },
];
