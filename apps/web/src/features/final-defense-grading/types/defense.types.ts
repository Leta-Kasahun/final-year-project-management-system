export type DefenseStatus =
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type GradeStatus = "DRAFT" | "SUBMITTED";

export type GradeComponentType =
  | "DOCUMENTATION"
  | "IMPLEMENTATION"
  | "PROPOSAL"
  | "INDIVIDUAL";

export type DefenseHistoryAction =
  | "DEFENSE_CREATED"
  | "DEFENSE_UPDATED"
  | "DEFENSE_COMPLETED"
  | "GRADE_DRAFT_SAVED"
  | "GRADE_SUBMITTED";

export interface DefenseUserSummary {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
  readonly studentId: string | null;
}

export interface DefenseMember {
  readonly studentProfileId: string;
  readonly userId: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
  readonly studentId: string | null;
  readonly isLeader: boolean;
}

export interface GradeComponentItem {
  readonly id: string;
  readonly component: GradeComponentType;
  readonly maxScore: number;
  readonly score: number | null;
  readonly comments: string | null;
  readonly evaluator: DefenseUserSummary;
  readonly evaluatedAt: string;
  readonly updatedAt: string;
}

export interface DefenseGradeItem {
  readonly id: string;
  readonly defenseRecordId: string;
  readonly academicCycleId: string;
  readonly groupId: string;
  readonly studentProfileId: string;
  readonly studentUserId: string;
  readonly student: DefenseUserSummary;
  readonly examiner: DefenseUserSummary;
  readonly status: GradeStatus;
  readonly gradeVersion: number;
  readonly comments: string | null;
  readonly documentationMark: number | null;
  readonly implementationMark: number | null;
  readonly proposalMark: number | null;
  readonly individualMark: number | null;
  readonly calculatedTotal: number | null;
  readonly components: readonly GradeComponentItem[];
  readonly submittedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DefenseMaterials {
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

export interface DefenseHistoryItem {
  readonly id: string;
  readonly defenseRecordId: string;
  readonly gradeId: string | null;
  readonly action: DefenseHistoryAction;
  readonly previousStatus: string | null;
  readonly newStatus: string | null;
  readonly snapshot: unknown;
  readonly reason: string | null;
  readonly actor: DefenseUserSummary;
  readonly createdAt: string;
}

export interface DefenseSummaryItem {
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
  readonly examiner: DefenseUserSummary | null;
  readonly createdBy: DefenseUserSummary;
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

export interface DefenseDetailItem extends DefenseSummaryItem {
  readonly advisor: DefenseUserSummary | null;
  readonly members: readonly DefenseMember[];
  readonly materials: DefenseMaterials;
  readonly grades: readonly DefenseGradeItem[];
  readonly history: readonly DefenseHistoryItem[];
}

export interface EligibleDefenseGroupItem {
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
  readonly advisor: DefenseUserSummary | null;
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

export interface ExaminerOption {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
}

export interface ListDefensesParams {
  readonly page: number;
  readonly limit: number;
  readonly status?: DefenseStatus;
  readonly cycleId?: string;
  readonly search?: string;
  readonly sortBy?: "defenseDate" | "createdAt" | "status" | "updatedAt";
  readonly sortOrder?: "asc" | "desc";
}

export interface ListEligibleGroupsParams {
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly onlyWithoutDefense?: boolean;
}

export interface CreateDefensePayload {
  readonly groupId: string;
  readonly examinerId?: string;
  readonly defenseDate?: string;
  readonly venue?: string;
  readonly notes?: string;
}

export interface UpdateDefensePayload {
  readonly examinerId?: string | null;
  readonly defenseDate?: string | null;
  readonly venue?: string | null;
  readonly notes?: string | null;
  readonly status?: DefenseStatus;
}

export interface DraftGradeEntryPayload {
  readonly studentId: string;
  readonly expectedVersion?: number;
  readonly documentationMark?: number | null;
  readonly implementationMark?: number | null;
  readonly proposalMark?: number | null;
  readonly individualMark?: number | null;
  readonly comments?: string | null;
}

export interface SubmitGradeEntryPayload {
  readonly studentId: string;
  readonly expectedVersion?: number;
  readonly documentationMark: number;
  readonly implementationMark: number;
  readonly proposalMark: number;
  readonly individualMark: number;
  readonly comments?: string | null;
}
