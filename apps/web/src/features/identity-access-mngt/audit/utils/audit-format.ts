import type { AuditActorSummary } from "../types/audit.types";

const ACTION_OVERRIDES: Record<string, string> = {
  LOGIN_SUCCESS: "Signed In",
  LOGIN_FAILED: "Failed Login Attempt",
  LOGOUT: "Signed Out",
  FIRST_LOGIN_COMPLETED: "First-Login Setup Completed",
  PASSWORD_RESET_BY_ADMIN: "Password Reset by Admin",
};

const ENTITY_LABELS: Record<string, string> = {
  User: "User Account",
  RefreshToken: "Session",
  FirstLoginSetup: "Onboarding",
  TitleSubmissionRound: "Title Round",
  TitleDecision: "Title Decision",
  Proposal: "Proposal",
  ProposalVersion: "Proposal Version",
  ProposalReview: "Proposal Review",
  ProjectDocument: "Workspace Document",
  DocumentVersion: "Document Version",
  RepositoryReference: "Repository Link",
  Task: "Task",
  TaskAssignment: "Task Assignment",
  TaskProgress: "Task Progress",
  WeeklyReport: "Weekly Report",
  DefenseRecord: "Defense Record",
  Grade: "Defense Grade",
  FinalResult: "Final Result",
  Appeal: "Appeal",
};

export function formatAuditAction(action: string): string {
  if (ACTION_OVERRIDES[action]) return ACTION_OVERRIDES[action];
  return action
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getAuditActionTone(
  action: string,
): "danger" | "info" | "neutral" {
  if (
    action.includes("FAILED") ||
    action.includes("REJECTED") ||
    action.includes("DEACTIVATED") ||
    action.includes("DELETED")
  ) {
    return "danger";
  }
  if (
    action.includes("APPROVED") ||
    action.includes("PUBLISHED") ||
    action.includes("FINALIZED") ||
    action.includes("COMPLETED") ||
    action.includes("SUBMITTED")
  ) {
    return "info";
  }
  return "neutral";
}

export function formatEntityTypeLabel(entityType: string): string {
  return (
    ENTITY_LABELS[entityType] ??
    entityType.replace(/([a-z])([A-Z])/g, "$1 $2")
  );
}

export function formatActorInitials(actor: AuditActorSummary | null): string {
  if (!actor) return "SY";
  const first = actor.firstName.trim().charAt(0).toUpperCase();
  const last = actor.lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || "U";
}

export function parseUserAgentSummary(userAgent: string | null): string {
  if (!userAgent?.trim()) return "—";

  let browser = "Browser";
  if (userAgent.includes("Edg/")) browser = "Edge";
  else if (userAgent.includes("Chrome/")) browser = "Chrome";
  else if (userAgent.includes("Firefox/")) browser = "Firefox";
  else if (userAgent.includes("Safari/")) browser = "Safari";
  else if (userAgent.toLowerCase().includes("curl")) browser = "cURL";

  let os = "";
  if (userAgent.includes("Windows")) os = "Windows";
  else if (userAgent.includes("Mac OS")) os = "macOS";
  else if (userAgent.includes("Linux")) os = "Linux";
  else if (userAgent.includes("Android")) os = "Android";
  else if (userAgent.includes("iPhone") || userAgent.includes("iPad")) os = "iOS";

  return os ? `${browser} · ${os}` : browser;
}
