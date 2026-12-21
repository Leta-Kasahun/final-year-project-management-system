import {
  AppealComponentDecisionType,
  type AppealComponentType,
  AppealStatus,
  ResultStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import {
  APPEAL_COMPONENT_MAX_MARK,
  APPEAL_DEADLINE_CALENDAR_DAYS,
  APPEAL_MAX_FILES_TOTAL,
} from "../constants/appeal.constants.js";
import type {
  AdvisorCriteriaSnapshot,
  AppealDetailDto,
} from "../types/appeal.types.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function computeAppealDeadline(publishedAt: Date): Date {
  const deadline = new Date(publishedAt.getTime());
  deadline.setUTCDate(deadline.getUTCDate() + APPEAL_DEADLINE_CALENDAR_DAYS);
  return deadline;
}

export function isWithinAppealDeadline(
  publishedAt: Date,
  now: Date = new Date(),
): boolean {
  return now.getTime() <= computeAppealDeadline(publishedAt).getTime();
}

export function getDaysRemaining(
  deadlineAt: Date,
  now: Date = new Date(),
): number {
  const diff = deadlineAt.getTime() - now.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / MS_PER_DAY);
}

export function evaluateResultEligibility(input: {
  status: ResultStatus;
  publishedAt: Date | null;
  hasExistingAppeal: boolean;
  now?: Date;
}): { eligible: boolean; reason: string | null; deadlineAt: Date | null } {
  if (input.status !== ResultStatus.PUBLISHED || !input.publishedAt) {
    return {
      eligible: false,
      reason: "Only officially published results can be appealed.",
      deadlineAt: null,
    };
  }
  const deadlineAt = computeAppealDeadline(input.publishedAt);
  if (input.hasExistingAppeal) {
    return {
      eligible: false,
      reason: "A formal appeal has already been submitted for this published result.",
      deadlineAt,
    };
  }
  if (!isWithinAppealDeadline(input.publishedAt, input.now)) {
    return {
      eligible: false,
      reason: `The ${APPEAL_DEADLINE_CALENDAR_DAYS}-calendar-day appeal submission deadline has passed.`,
      deadlineAt,
    };
  }
  return { eligible: true, reason: null, deadlineAt };
}

export function generateAppealReferenceCode(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `APP-${year}-${rand}`;
}

export function deriveFinalAppealStatus(
  decisions: readonly AppealComponentDecisionType[],
): AppealStatus {
  if (decisions.length === 0) {
    throw new Error("At least one component decision is required");
  }
  const acceptedCount = decisions.filter(
    (d) => d === AppealComponentDecisionType.ACCEPTED,
  ).length;

  if (acceptedCount === decisions.length) return AppealStatus.APPROVED;
  if (acceptedCount === 0) return AppealStatus.REJECTED;
  return AppealStatus.PARTIALLY_APPROVED;
}

export function isValidComponentMark(
  componentType: AppealComponentType,
  mark: number | undefined,
): boolean {
  if (mark === undefined) return true;
  const max = APPEAL_COMPONENT_MAX_MARK[componentType];
  return Number.isFinite(mark) && mark >= 0 && mark <= max;
}

export function canUploadEvidenceInStatus(status: AppealStatus): boolean {
  return (
    status === AppealStatus.SUBMITTED ||
    status === AppealStatus.RETURNED_FOR_INFORMATION
  );
}

export function hasFileCountCapacity(
  existingCount: number,
  incomingCount: number,
): boolean {
  return existingCount + incomingCount <= APPEAL_MAX_FILES_TOTAL;
}

export function parseAdvisorCriteriaSnapshot(
  raw: unknown,
): AdvisorCriteriaSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const keys = [
    "cp1Mark",
    "cp2Mark",
    "cp3Mark",
    "cp4Mark",
    "cp5Mark",
    "cp6Mark",
    "individualMark",
  ] as const;
  for (const key of keys) {
    if (typeof obj[key] !== "number" || !Number.isFinite(obj[key])) {
      return null;
    }
  }
  return {
    cp1Mark: obj.cp1Mark as number,
    cp2Mark: obj.cp2Mark as number,
    cp3Mark: obj.cp3Mark as number,
    cp4Mark: obj.cp4Mark as number,
    cp5Mark: obj.cp5Mark as number,
    cp6Mark: obj.cp6Mark as number,
    individualMark: obj.individualMark as number,
  };
}

/**
 * Strips confidential internal committee discussions, private reviewer comments,
 * internal Department Head notes, and internal audit history entries when the viewer is a STUDENT.
 */
export function redactAppealForViewer(
  detail: AppealDetailDto,
  role: UserRole,
): AppealDetailDto {
  if (role !== UserRole.STUDENT) {
    return detail;
  }

  return {
    ...detail,
    departmentHeadInternalNotes: undefined,
    correctionError: null,
    reviews: detail.reviews
      .filter((r) => Boolean(r.studentVisibleSummary))
      .map((r) => ({
        id: r.id,
        versionNumber: r.versionNumber,
        reviewerName: "Examiner Committee",
        overallRecommendation: r.overallRecommendation,
        overallSummary: undefined,
        studentVisibleSummary: r.studentVisibleSummary,
        submittedAt: r.submittedAt,
        components: r.components.map((c) => ({
          ...c,
          internalNotes: undefined,
        })),
      })),
    history: detail.history.filter((h) => !h.isInternal),
  };
}

export function isAdvisorConflictOfInterest(
  originalAdvisorUserId: string | null,
  candidateUserId: string,
): boolean {
  return (
    originalAdvisorUserId !== null && originalAdvisorUserId === candidateUserId
  );
}
