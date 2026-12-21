import { formatDisplayDate } from "@/shared/utils";
import type { AuditActorSummary, AuditLogItem } from "../types/audit.types";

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

export interface AuditDeviceBreakdown {
  readonly device: "Desktop" | "Mobile" | "Tablet" | "API client" | "Unknown";
  readonly browser: string;
  readonly os: string;
}

export interface AuditChangeRow {
  readonly field: string;
  readonly before?: string;
  readonly after: string;
}

export interface AuditMetadataBreakdown {
  readonly kind: "diff" | "attributes";
  readonly rows: readonly AuditChangeRow[];
  readonly unchangedCount?: number;
}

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

const SECURITY_ACTION_SET = new Set<string>([
  "LOGIN_SUCCESS",
  "LOGIN_FAILED",
  "LOGOUT",
  "TOKEN_REFRESHED",
  "FIRST_LOGIN_COMPLETED",
  "PASSWORD_CHANGED",
  "USER_CREATED",
  "USER_UPDATED",
  "ROLE_UPDATED",
  "USER_ACTIVATED",
  "USER_DEACTIVATED",
  "PASSWORD_RESET_BY_ADMIN",
]);

export function getAuditActionCategory(
  action: string,
): "SECURITY" | "WORKFLOW" {
  return SECURITY_ACTION_SET.has(action) ? "SECURITY" : "WORKFLOW";
}

export function formatActorInitials(actor: AuditActorSummary | null): string {
  if (!actor) return "SY";
  const first = actor.firstName.trim().charAt(0).toUpperCase();
  const last = actor.lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || "U";
}

export function humanizeAuditKey(key: string): string {
  return key
    .split(".")
    .filter(Boolean)
    .map((segment) =>
      segment
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/[_-]+/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
    )
    .join(" / ");
}

export function formatRelativeTime(iso: string, nowMs = Date.now()): string {
  const timestamp = new Date(iso).getTime();
  if (Number.isNaN(timestamp)) return "";
  const diffSeconds = Math.round((nowMs - timestamp) / 1000);
  if (diffSeconds < 45) return "just now";
  const diffMinutes = Math.round(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDisplayDate(iso);
}

export function buildAuditHeadline(log: AuditLogItem): string {
  const actorName = log.actor
    ? `${log.actor.firstName} ${log.actor.lastName}`.trim()
    : "System";

  if (log.action === "LOGIN_SUCCESS") return `${actorName} signed in`;
  if (log.action === "LOGIN_FAILED") return "Failed sign-in attempt";
  if (log.action === "LOGOUT") return `${actorName} signed out`;

  return `${actorName} · ${formatAuditAction(log.action)} · ${formatEntityTypeLabel(log.entityType)}`;
}

export function extractDeviceBrowserOs(
  userAgent: string | null,
): AuditDeviceBreakdown {
  if (!userAgent?.trim()) {
    return { device: "Unknown", browser: "—", os: "—" };
  }

  let browser = "Browser";
  const edgeMatch = /Edg\/(\d+)/.exec(userAgent);
  const chromeMatch = /Chrome\/(\d+)/.exec(userAgent);
  const firefoxMatch = /Firefox\/(\d+)/.exec(userAgent);
  const safariVersionMatch = /Version\/(\d+)/.exec(userAgent);

  if (edgeMatch) browser = `Edge ${edgeMatch[1]}`;
  else if (chromeMatch) browser = `Chrome ${chromeMatch[1]}`;
  else if (firefoxMatch) browser = `Firefox ${firefoxMatch[1]}`;
  else if (userAgent.includes("Safari/")) {
    browser = safariVersionMatch ? `Safari ${safariVersionMatch[1]}` : "Safari";
  } else if (userAgent.toLowerCase().includes("curl")) browser = "cURL";
  else if (userAgent.toLowerCase().includes("postman")) browser = "Postman";

  let os = "—";
  if (userAgent.includes("Windows")) os = "Windows";
  else if (userAgent.includes("iPhone") || userAgent.includes("iPad")) os = "iOS";
  else if (userAgent.includes("Mac OS")) os = "macOS";
  else if (userAgent.includes("Android")) os = "Android";
  else if (userAgent.includes("Linux")) os = "Linux";

  let device: AuditDeviceBreakdown["device"] = "Desktop";
  if (browser === "cURL" || browser === "Postman") {
    device = "API client";
  } else if (userAgent.includes("iPad") || userAgent.includes("Tablet")) {
    device = "Tablet";
  } else if (
    userAgent.includes("Mobile") ||
    userAgent.includes("Android") ||
    userAgent.includes("iPhone")
  ) {
    device = "Mobile";
  }

  return { device, browser, os };
}

export function formatReadableUserAgent(userAgent: string | null): string {
  if (!userAgent?.trim()) return "—";
  const { device, browser, os } = extractDeviceBrowserOs(userAgent);
  if (device === "API client") return `${browser} (API client)`;
  const platform = os !== "—" ? `${browser} on ${os}` : browser;
  return device !== "Unknown" ? `${platform} · ${device}` : platform;
}

export function parseUserAgentSummary(userAgent: string | null): string {
  if (!userAgent?.trim()) return "—";
  const { browser, os } = extractDeviceBrowserOs(userAgent);
  return os !== "—" ? `${browser} · ${os}` : browser;
}

export function formatIpAddress(ipAddress: string | null): string {
  if (!ipAddress?.trim()) return "—";
  const trimmed = ipAddress.trim();
  const normalized = trimmed.startsWith("::ffff:")
    ? trimmed.slice(7)
    : trimmed;
  if (normalized === "::1" || normalized === "127.0.0.1") {
    return "Localhost (127.0.0.1)";
  }
  return normalized;
}

const READABLE_TARGET_KEYS = [
  "identifier",
  "title",
  "proposalTitle",
  "projectTitle",
  "groupName",
  "groupCode",
  "cycleName",
  "documentName",
  "fileName",
  "studentId",
  "username",
  "email",
  "name",
  "label",
] as const;

export function formatAuditTargetSummary(log: AuditLogItem): string {
  if (log.metadata) {
    for (const key of READABLE_TARGET_KEYS) {
      const candidate = log.metadata[key];
      if (typeof candidate === "string" && candidate.trim()) {
        return key === "username" && !candidate.startsWith("@")
          ? `@${candidate.trim()}`
          : candidate.trim();
      }
    }
  }

  if (log.entityId && !isOpaqueIdField("entityId", log.entityId)) {
    return log.entityId;
  }

  if (
    log.action === "LOGIN_SUCCESS" ||
    log.action === "LOGOUT" ||
    log.action === "FIRST_LOGIN_COMPLETED"
  ) {
    return log.actor ? `@${log.actor.username}` : "Session";
  }

  return log.entityId ? `${formatEntityTypeLabel(log.entityType)} record` : "—";
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CUID_OR_OPAQUE_ID_RE = /^c[a-z0-9]{20,}$/i;

function isOpaqueIdField(key: string, value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (UUID_RE.test(trimmed) || CUID_OR_OPAQUE_ID_RE.test(trimmed)) {
    return true;
  }
  const leaf = key.split(".").pop() ?? key;
  return (
    (leaf === "id" || leaf.endsWith("Id") || leaf.endsWith("_id")) &&
    trimmed.length >= 16 &&
    !trimmed.includes("/") &&
    !trimmed.includes(" ")
  );
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatAuditValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    const primitivesOnly = value.every(
      (item) =>
        typeof item === "string" ||
        typeof item === "number" ||
        typeof item === "boolean",
    );
    return primitivesOnly
      ? value.map(String).join(", ")
      : `${value.length} item(s)`;
  }
  return JSON.stringify(value);
}

function flattenRecord(
  input: Record<string, unknown>,
  prefix = "",
  depth = 0,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (isPlainRecord(value) && depth < 3) {
      const nested = flattenRecord(value, path, depth + 1);
      if (Object.keys(nested).length > 0) {
        Object.assign(out, nested);
        continue;
      }
    }
    out[path] = value;
  }
  return out;
}

export function extractMetadataBreakdown(
  metadata: Record<string, unknown> | null,
): AuditMetadataBreakdown | null {
  if (!metadata || Object.keys(metadata).length === 0) return null;

  const beforeCandidate = isPlainRecord(metadata.before)
    ? metadata.before
    : isPlainRecord(metadata.previous)
      ? metadata.previous
      : null;
  const afterCandidate = isPlainRecord(metadata.after)
    ? metadata.after
    : isPlainRecord(metadata.next)
      ? metadata.next
      : null;

  if (beforeCandidate && afterCandidate) {
    const flatBefore = flattenRecord(beforeCandidate);
    const flatAfter = flattenRecord(afterCandidate);
    const keys = Array.from(
      new Set([...Object.keys(flatBefore), ...Object.keys(flatAfter)]),
    );
    const changed = keys
      .filter(
        (key) =>
          !isOpaqueIdField(key, flatBefore[key]) &&
          !isOpaqueIdField(key, flatAfter[key]) &&
          JSON.stringify(flatBefore[key]) !== JSON.stringify(flatAfter[key]),
      )
      .map((key) => ({
        field: humanizeAuditKey(key),
        before: formatAuditValue(flatBefore[key]),
        after: formatAuditValue(flatAfter[key]),
      }));

    return {
      kind: "diff",
      rows: changed,
      unchangedCount: keys.length - changed.length,
    };
  }

  const flat = flattenRecord(metadata);
  const rows: AuditChangeRow[] = Object.entries(flat)
    .filter(([key, value]) => !isOpaqueIdField(key, value))
    .map(([key, value]) => ({
      field: humanizeAuditKey(key),
      after: formatAuditValue(value),
    }));

  if (rows.length === 0) return null;
  return { kind: "attributes", rows };
}
