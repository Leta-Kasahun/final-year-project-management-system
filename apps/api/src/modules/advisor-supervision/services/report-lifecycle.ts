import { WeeklyReportStatus } from "../../../generated/prisma/client.js";
import { ConflictError } from "../../../shared/index.js";
const ALLOWED_TRANSITIONS: Record<
  WeeklyReportStatus,
  readonly WeeklyReportStatus[]
> = {
  [WeeklyReportStatus.DRAFT]: [WeeklyReportStatus.SUBMITTED],
  [WeeklyReportStatus.SUBMITTED]: [WeeklyReportStatus.REVIEWED],
  [WeeklyReportStatus.REVIEWED]: [],
};

export const reportLifecycle = {
  canTransition(
    from: WeeklyReportStatus,
    to: WeeklyReportStatus,
  ): boolean {
    return ALLOWED_TRANSITIONS[from].includes(to);
  },

  assertTransition(from: WeeklyReportStatus, to: WeeklyReportStatus): void {
    if (!reportLifecycle.canTransition(from, to)) {
      throw new ConflictError(
        `Weekly report cannot move from ${from} to ${to}`,
      );
    }
  },

  isEditable(status: WeeklyReportStatus): boolean {
    return status === WeeklyReportStatus.DRAFT;
  },

  assertEditable(status: WeeklyReportStatus): void {
    if (!reportLifecycle.isEditable(status)) {
      throw new ConflictError("Only draft weekly reports can be modified");
    }
  },
};
