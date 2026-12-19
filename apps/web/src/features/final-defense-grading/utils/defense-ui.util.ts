import type {
  DefenseHistoryAction,
  DefenseStatus,
  GradeStatus,
} from "../types";

export const GRADE_MAXIMA = {
  DOCUMENTATION: 30,
  IMPLEMENTATION: 30,
  PROPOSAL: 20,
} as const;

export const TOTAL_DEFENSE_MARKS = 80;

export interface StatusMeta {
  readonly label: string;
  readonly className: string;
}

export const DEFENSE_STATUS_META: Record<DefenseStatus, StatusMeta> = {
  SCHEDULED: {
    label: "Scheduled",
    className: "border-brand-primary bg-brand-active text-brand-hover",
  },
  IN_PROGRESS: {
    label: "In Progress",
    className: "border-accent bg-secondary text-accent",
  },
  COMPLETED: {
    label: "Completed",
    className: "border-success bg-success/10 text-text-success",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "border-destructive bg-destructive/10 text-text-error",
  },
};

export const GRADE_STATUS_META: Record<GradeStatus, StatusMeta> = {
  DRAFT: {
    label: "Draft",
    className: "border-border-default bg-bg-main text-text-body",
  },
  SUBMITTED: {
    label: "Submitted",
    className: "border-success bg-success/10 text-text-success",
  },
};

export const HISTORY_ACTION_LABELS: Record<DefenseHistoryAction, string> = {
  DEFENSE_CREATED: "Defense Record Created",
  DEFENSE_UPDATED: "Defense Details Updated",
  DEFENSE_COMPLETED: "Defense Completed",
  GRADE_DRAFT_SAVED: "Draft Grades Saved",
  GRADE_SUBMITTED: "Examiner Grades Submitted",
};

export interface StudentGradeFormRow {
  studentId: string;
  expectedVersion: number;
  status: GradeStatus;
  documentationMark: string;
  implementationMark: string;
  proposalMark: string;
  comments: string;
}

export function parseMarkInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return Number.NaN;
  return Math.round(num * 100) / 100;
}

export function computePreviewTotal(row: StudentGradeFormRow): number | null {
  const doc = parseMarkInput(row.documentationMark);
  const impl = parseMarkInput(row.implementationMark);
  const prop = parseMarkInput(row.proposalMark);

  if (
    doc === null ||
    impl === null ||
    prop === null ||
    Number.isNaN(doc) ||
    Number.isNaN(impl) ||
    Number.isNaN(prop)
  ) {
    return null;
  }

  return Math.round((doc + impl + prop) * 100) / 100;
}

export function splitIsoDateTime(iso: string | null | undefined): {
  date: string;
  time: string;
} {
  if (!iso) return { date: "", time: "09:00" };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return { date: "", time: "09:00" };
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
  };
}

export function combineDateAndTimeToIso(
  date: string,
  time: string,
): string | null {
  const trimmedDate = date.trim();
  if (!trimmedDate) return null;
  const safeTime = /^\d{2}:\d{2}$/.test(time.trim()) ? time.trim() : "09:00";
  const parsed = new Date(`${trimmedDate}T${safeTime}:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function formatDefenseDateTime(iso: string | null | undefined): string {
  if (!iso) return "Not scheduled";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Not scheduled";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

