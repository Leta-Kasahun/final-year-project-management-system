import type { LucideIcon } from "lucide-react";
import {
  Award,
  BarChart3,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  FolderOpen,
  GraduationCap,
  History,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  UserRoundCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { USER_ROLES, type UserRole } from "./roles";
import { ROLE_HOME_ROUTE, ROUTES } from "./routes";

export type NavGroupId =
  | "academic"
  | "workflow"
  | "execution"
  | "grading"
  | "reports";

export interface NavGroupDefinition {
  readonly id: NavGroupId;
  readonly label: string;
  readonly icon: LucideIcon;
}

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: UserRole[];
  groupId?: NavGroupId;
  bottom?: boolean;
  exact?: boolean;
  requiresCompletedLogin?: boolean;
}

export const NAV_GROUPS: readonly NavGroupDefinition[] = [
  {
    id: "academic",
    label: "Academic & Groups",
    icon: GraduationCap,
  },
  {
    id: "workflow",
    label: "Project Workflow",
    icon: FileText,
  },
  {
    id: "execution",
    label: "Execution & Supervision",
    icon: CheckSquare,
  },
  {
    id: "grading",
    label: "Defense, Grading & Appeals",
    icon: Award,
  },
  {
    id: "reports",
    label: "Reports",
    icon: BarChart3,
  },
];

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
    label: "Academic Cycles",
    href: ROUTES.ACADEMIC_CYCLES,
    icon: CalendarDays,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "academic",
  },
  {
    label: "Project Groups",
    href: ROUTES.ACADEMIC_GROUPS,
    icon: FolderKanban,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "academic",
  },
  {
    label: "My Groups",
    href: ROUTES.MY_GROUPS,
    icon: UserRoundCheck,
    roles: [USER_ROLES.STUDENT, USER_ROLES.ADVISOR],
    groupId: "academic",
  },
  {
    label: "Project Titles",
    href: ROUTES.STUDENT_TITLES,
    icon: FileText,
    roles: [USER_ROLES.STUDENT],
    groupId: "workflow",
  },
  {
    label: "Title Examination",
    href: ROUTES.EXAMINER_TITLES,
    icon: ClipboardCheck,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
    groupId: "workflow",
  },
  {
    label: "Title Monitoring",
    href: ROUTES.TITLE_MONITORING,
    icon: ListChecks,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "workflow",
  },
  {
    label: "My Proposal",
    href: ROUTES.PROPOSALS.MY_PROPOSAL,
    icon: FileText,
    roles: [USER_ROLES.STUDENT],
    groupId: "workflow",
    requiresCompletedLogin: true,
  },
  {
    label: "Proposal Review",
    href: ROUTES.PROPOSALS.REVIEW,
    icon: FileCheck2,
    roles: [USER_ROLES.PROPOSAL_COMMITTEE, USER_ROLES.ADVISOR],
    groupId: "workflow",
    requiresCompletedLogin: true,
  },
  {
    label: "Proposal Monitoring",
    href: ROUTES.PROPOSALS.REVIEW,
    icon: FileCheck2,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "workflow",
    requiresCompletedLogin: true,
  },
  {
    label: "Project Workspace",
    href: ROUTES.WORKSPACE.ROOT,
    icon: FolderOpen,
    roles: [USER_ROLES.STUDENT],
    groupId: "workflow",
  },
  {
    label: "Group Workspaces",
    href: ROUTES.WORKSPACE.ADVISOR,
    icon: FolderOpen,
    roles: [USER_ROLES.ADVISOR],
    groupId: "workflow",
  },
  {
    label: "Workspace Monitoring",
    href: ROUTES.WORKSPACE.ACADEMIC_MONITORING,
    icon: FolderKanban,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "workflow",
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
    groupId: "execution",
  },
  {
    label: "Weekly Supervision",
    href: ROUTES.SUPERVISION,
    icon: NotebookPen,
    roles: [USER_ROLES.ADVISOR, USER_ROLES.DEPARTMENT_HEAD],
    groupId: "execution",
  },
  {
    label: "Final Defense & Grading",
    href: ROUTES.EXAMINER_DEFENSE,
    icon: Award,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
    groupId: "grading",
  },
  {
    label: "Defense Monitoring",
    href: ROUTES.DEFENSE_MONITORING,
    icon: Award,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "grading",
  },
  {
    label: "Advisor Evaluations",
    href: ROUTES.RESULTS.ADVISOR_EVALUATIONS,
    icon: ClipboardCheck,
    roles: [USER_ROLES.ADVISOR],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "Advisor Evaluation Review",
    href: ROUTES.RESULTS.DEPARTMENT_HEAD_EVALUATIONS,
    icon: ClipboardCheck,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "Result Management",
    href: ROUTES.RESULTS.EXAMINER,
    icon: ClipboardList,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "Result Monitoring",
    href: ROUTES.RESULTS.DEPARTMENT_HEAD,
    icon: ClipboardList,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "My Results",
    href: ROUTES.RESULTS.STUDENT,
    icon: Award,
    roles: [USER_ROLES.STUDENT],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "My Appeals",
    href: ROUTES.APPEALS.STUDENT,
    icon: FileText,
    roles: [USER_ROLES.STUDENT],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "Appeal Management",
    href: ROUTES.APPEALS.DEPARTMENT_HEAD,
    icon: FileText,
    roles: [USER_ROLES.DEPARTMENT_HEAD],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "Assigned Appeals",
    href: ROUTES.APPEALS.EXAMINER,
    icon: FileText,
    roles: [USER_ROLES.EXAMINER_COMMITTEE],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "Evaluation Appeals",
    href: ROUTES.APPEALS.ADVISOR,
    icon: FileText,
    roles: [USER_ROLES.ADVISOR],
    groupId: "grading",
    requiresCompletedLogin: true,
  },
  {
    label: "Department Overview",
    href: ROUTES.REPORTING.DEPARTMENT_OVERVIEW,
    icon: LayoutDashboard,
    roles: ADMIN_AND_DEPARTMENT_HEAD,
    groupId: "reports",
    exact: true,
  },
  {
    label: "Group Progress",
    href: ROUTES.REPORTING.GROUP_PROGRESS,
    icon: FolderKanban,
    roles: [...ADMIN_AND_DEPARTMENT_HEAD, USER_ROLES.ADVISOR],
    groupId: "reports",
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
    groupId: "reports",
  },
  {
    label: "Advisor Workload",
    href: ROUTES.REPORTING.ADVISOR_WORKLOAD,
    icon: UsersRound,
    roles: [...ADMIN_AND_DEPARTMENT_HEAD, USER_ROLES.ADVISOR],
    groupId: "reports",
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
    groupId: "reports",
  },
  {
    label: "System Log",
    href: ROUTES.AUDIT_LOGS,
    icon: History,
    roles: [USER_ROLES.SUPER_ADMIN, USER_ROLES.DEPARTMENT_HEAD],
    bottom: true,
    requiresCompletedLogin: true,
  },
];

export function isNavItemActive(
  item: Pick<NavItem, "href" | "exact">,
  pathname: string,
  role?: UserRole,
): boolean {
  const homeRoute = role ? ROLE_HOME_ROUTE[role] : undefined;
  return (
    pathname === item.href ||
    (item.href === ROUTES.DASHBOARD.ROOT &&
      Boolean(homeRoute && pathname === homeRoute)) ||
    (!item.exact &&
      item.href !== ROUTES.DASHBOARD.ROOT &&
      pathname.startsWith(item.href))
  );
}

export interface ResolvedBreadcrumb {
  label: string;
  href?: string;
}

export function resolveNavBreadcrumbs(
  pathname: string,
  role?: UserRole,
): ResolvedBreadcrumb[] | null {
  const normalized = pathname.split("?")[0] ?? pathname;
  const roleHomeRoutes = new Set<string>([
    ROUTES.DASHBOARD.ROOT,
    ...Object.values(ROLE_HOME_ROUTE),
  ]);

  if (roleHomeRoutes.has(normalized)) {
    return [{ label: "Dashboard" }];
  }

  if (normalized === ROUTES.PROFILE) {
    return [{ label: "Account" }, { label: "Profile" }];
  }

  if (normalized === ROUTES.SETTINGS) {
    return [{ label: "Account" }, { label: "Settings" }];
  }

  const candidateItems = DASHBOARD_NAV_ITEMS.filter(
    (item) =>
      item.href !== ROUTES.DASHBOARD.ROOT &&
      (!role || item.roles.includes(role)),
  );

  const matches = candidateItems
    .filter((item) =>
      item.exact ? normalized === item.href : normalized.startsWith(item.href),
    )
    .sort((a, b) => b.href.length - a.href.length);

  const matched = matches[0];
  if (!matched) return null;

  if (!matched.groupId) {
    return [{ label: matched.label }];
  }

  const groupSiblings = candidateItems.filter(
    (item) => item.groupId === matched.groupId,
  );
  const group = NAV_GROUPS.find((g) => g.id === matched.groupId);
  if (!group || groupSiblings.length <= 1) {
    return [{ label: matched.label }];
  }

  const overviewChild =
    matched.groupId === "reports"
      ? groupSiblings.find(
          (item) => item.href === ROUTES.REPORTING.DEPARTMENT_OVERVIEW,
        )
      : undefined;

  return [
    {
      label: group.label,
      ...(overviewChild && overviewChild.href !== normalized
        ? { href: overviewChild.href }
        : {}),
    },
    { label: matched.label },
  ];
}
