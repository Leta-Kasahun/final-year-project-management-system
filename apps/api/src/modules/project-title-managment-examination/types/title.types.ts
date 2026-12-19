import type {
  ProjectTitleStatus,
  TitleDecisionType,
  TitleRoundStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import type { PaginationMetadata } from "../../../shared/index.js";

export interface TitleRequestContext {
  readonly actorId: string;
  readonly actorRole: UserRole;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

export interface TitleUserSummaryDto {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly studentId: string | null;
}

export interface ProjectTitleDto {
  readonly id: string;
  readonly roundId: string;
  readonly slotIndex: number;
  readonly title: string;
  readonly description: string;
  readonly status: ProjectTitleStatus;
  readonly reviewComment: string | null;
  readonly fileName: string | null;
  readonly mimeType: string | null;
  readonly fileSizeBytes: number | null;
  readonly hasFile: boolean;
  readonly uploadedBy: TitleUserSummaryDto | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TitleDecisionDto {
  readonly id: string;
  readonly roundId: string;
  readonly decisionType: TitleDecisionType;
  readonly selectedTitleId: string | null;
  readonly feedback: string | null;
  readonly decidedBy: TitleUserSummaryDto;
  readonly decidedAt: string;
}

export interface TitleGroupSummaryDto {
  readonly id: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly academicCycle: {
    readonly id: string;
    readonly name: string;
  };
}

export interface TitleRoundDto {
  readonly id: string;
  readonly groupId: string;
  readonly roundNumber: number;
  readonly status: TitleRoundStatus;
  readonly group: TitleGroupSummaryDto;
  readonly createdBy: TitleUserSummaryDto;
  readonly submittedBy: TitleUserSummaryDto | null;
  readonly submittedAt: string | null;
  readonly titles: readonly ProjectTitleDto[];
  readonly decision: TitleDecisionDto | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MyGroupTitlesDto {
  readonly group: TitleGroupSummaryDto | null;
  readonly isLeader: boolean;
  readonly canManageDraft: boolean;
  readonly approvedTitle: ProjectTitleDto | null;
  readonly activeRound: TitleRoundDto | null;
  readonly rounds: readonly TitleRoundDto[];
}

export interface MonitoringMemberDto {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly studentId: string | null;
  readonly isLeader: boolean;
}

export interface GroupTitleMonitoringDto {
  readonly groupId: string;
  readonly groupName: string;
  readonly isActive: boolean;
  readonly academicCycle: {
    readonly id: string;
    readonly name: string;
  };
  readonly memberCount: number;
  readonly members: readonly MonitoringMemberDto[];
  readonly leaderName: string | null;
  readonly advisorName: string | null;
  readonly latestRoundNumber: number;
  readonly latestSubmittedRoundId: string | null;
  readonly latestStatus: TitleRoundStatus | "NOT_STARTED";
  readonly approvedTitle: string | null;
  readonly approvedAt: string | null;
  readonly updatedAt: string;
}

export interface PaginatedRoundsResult {
  readonly items: readonly TitleRoundDto[];
  readonly pagination: PaginationMetadata;
}

export interface PaginatedMonitoringResult {
  readonly items: readonly GroupTitleMonitoringDto[];
  readonly pagination: PaginationMetadata;
}

export interface AuthorizedFileResult {
  readonly absolutePath: string;
  readonly downloadName: string;
  readonly mimeType: string;
}
