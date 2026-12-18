import type {
  DefenseHistoryAction,
  DefenseStatus,
  GradeComponentType,
  GradeStatus,
  UserRole,
} from "../../../generated/prisma/client.js";

export const GRADE_COMPONENT_MAXIMA = {
  DOCUMENTATION: 30,
  IMPLEMENTATION: 30,
  PROPOSAL: 20,
  INDIVIDUAL: 20,
} as const satisfies Record<GradeComponentType, number>;

export const TOTAL_DEFENSE_MARKS = 100;

export interface DefenseRequestContext {
  readonly actorId: string;
  readonly actorRole: UserRole;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

export interface DefenseUserSummaryDto {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
  readonly studentId: string | null;
}

export interface DefenseMemberDto {
  readonly studentProfileId: string;
  readonly userId: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
  readonly studentId: string | null;
  readonly isLeader: boolean;
}

export interface GradeComponentDto {
  readonly id: string;
  readonly component: GradeComponentType;
  readonly maxScore: number;
  readonly score: number | null;
  readonly comments: string | null;
  readonly evaluator: DefenseUserSummaryDto;
  readonly evaluatedAt: string;
  readonly updatedAt: string;
}

export interface DefenseGradeDto {
  readonly id: string;
  readonly defenseRecordId: string;
  readonly academicCycleId: string;
  readonly groupId: string;
  readonly studentProfileId: string;
  readonly studentUserId: string;
  readonly student: DefenseUserSummaryDto;
  readonly examiner: DefenseUserSummaryDto;
  readonly status: GradeStatus;
  readonly gradeVersion: number;
  readonly comments: string | null;
  readonly documentationMark: number | null;
  readonly implementationMark: number | null;
  readonly proposalMark: number | null;
  readonly individualMark: number | null;
  readonly calculatedTotal: number | null;
  readonly components: readonly GradeComponentDto[];
  readonly submittedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DefenseMaterialsDto {
  readonly approvedTitle: {
    readonly id: string;
    readonly title: string;
    readonly description: string;
    readonly fileName: string | null;
    readonly hasFile: boolean;
  } | null;
  readonly proposal: {
    readonly id: string;
    readonly status: string;
    readonly versionNumber: number | null;
    readonly fileName: string | null;
    readonly submittedAt: string;
  } | null;
  readonly srsDocument: {
    readonly id: string;
    readonly status: string;
    readonly versionNumber: number | null;
    readonly fileName: string | null;
    readonly submittedAt: string | null;
  } | null;
  readonly repository: {
    readonly id: string;
    readonly url: string;
    readonly isValidated: boolean;
    readonly updatedAt: string;
  } | null;
}

export interface DefenseHistoryDto {
  readonly id: string;
  readonly defenseRecordId: string;
  readonly gradeId: string | null;
  readonly action: DefenseHistoryAction;
  readonly previousStatus: string | null;
  readonly newStatus: string | null;
  readonly snapshot: unknown;
  readonly reason: string | null;
  readonly actor: DefenseUserSummaryDto;
  readonly createdAt: string;
}

export interface DefenseSummaryDto {
  readonly id: string;
  readonly groupId: string;
  readonly groupName: string;
  readonly academicCycle: {
    readonly id: string;
    readonly name: string;
  };
  readonly approvedTitle: {
    readonly id: string;
    readonly title: string;
  } | null;
  readonly examiner: DefenseUserSummaryDto | null;
  readonly createdBy: DefenseUserSummaryDto;
  readonly defenseDate: string | null;
  readonly venue: string | null;
  readonly status: DefenseStatus;
  readonly notes: string | null;
  readonly memberCount: number;
  readonly submittedGradesCount: number;
  readonly draftGradesCount: number;
  readonly completedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DefenseDetailDto extends DefenseSummaryDto {
  readonly advisor: DefenseUserSummaryDto | null;
  readonly members: readonly DefenseMemberDto[];
  readonly materials: DefenseMaterialsDto;
  readonly grades: readonly DefenseGradeDto[];
  readonly history: readonly DefenseHistoryDto[];
}

export interface EligibleDefenseGroupDto {
  readonly groupId: string;
  readonly groupName: string;
  readonly academicCycle: {
    readonly id: string;
    readonly name: string;
  };
  readonly approvedTitle: {
    readonly id: string;
    readonly title: string;
  };
  readonly advisor: DefenseUserSummaryDto | null;
  readonly memberCount: number;
  readonly proposalStatus: string | null;
  readonly srsStatus: string | null;
  readonly hasRepository: boolean;
  readonly activeDefense: {
    readonly id: string;
    readonly status: DefenseStatus;
    readonly defenseDate: string | null;
    readonly venue: string | null;
  } | null;
}

export interface ExaminerOptionDto {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
}

export interface PaginatedDefenseResult<T> {
  readonly items: readonly T[];
  readonly pagination: {
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
  };
}

/**
 * Cross-module grading handoff contract consumed by Module 10
 * (Grade Calculation & Result Publication).
 */
export interface M08DefenseGradeInput {
  readonly defenseRecordId: string;
  readonly academicCycleId: string;
  readonly projectId: string;
  readonly groupId: string;
  readonly studentId: string;
  readonly studentProfileId: string;
  readonly examinerId: string;
  readonly documentationMark: number | null;
  readonly implementationMark: number | null;
  readonly proposalMark: number | null;
  readonly individualMark: number | null;
  readonly gradeVersion: number;
  readonly gradingStatus: "DRAFT" | "SUBMITTED";
  readonly comments: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}
