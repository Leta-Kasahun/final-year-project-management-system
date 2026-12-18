export type TitleRoundStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED_TITLE_SELECTED"
  | "ALL_REJECTED";

export type TitleDecisionType = "APPROVED" | "REJECTED_ALL";

export type ProjectTitleStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface TitleUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
}

export interface ProjectTitleItem {
  id: string;
  roundId: string;
  slotIndex: number;
  title: string;
  description: string;
  status: ProjectTitleStatus;
  reviewComment: string | null;
  fileName: string | null;
  mimeType: string | null;
  fileSizeBytes: number | null;
  hasFile: boolean;
  uploadedBy: TitleUserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface TitleDecisionItem {
  id: string;
  roundId: string;
  decisionType: TitleDecisionType;
  selectedTitleId: string | null;
  feedback: string | null;
  decidedBy: TitleUserSummary;
  decidedAt: string;
}

export interface TitleGroupSummary {
  id: string;
  name: string;
  isActive: boolean;
  academicCycle: {
    id: string;
    name: string;
  };
}

export interface TitleRoundItem {
  id: string;
  groupId: string;
  roundNumber: number;
  status: TitleRoundStatus;
  group: TitleGroupSummary;
  createdBy: TitleUserSummary;
  submittedBy: TitleUserSummary | null;
  submittedAt: string | null;
  titles: ProjectTitleItem[];
  decision: TitleDecisionItem | null;
  createdAt: string;
  updatedAt: string;
}

export interface MyGroupTitlesResponse {
  group: TitleGroupSummary | null;
  isLeader: boolean;
  canManageDraft: boolean;
  approvedTitle: ProjectTitleItem | null;
  activeRound: TitleRoundItem | null;
  rounds: TitleRoundItem[];
}

export interface TitleRoundDetailResponse {
  round: TitleRoundItem;
  history: TitleRoundItem[];
}

export interface ApprovedGroupTitleResponse {
  groupId: string;
  approvedTitle: ProjectTitleItem | null;
  decision: TitleDecisionItem | null;
}

export interface MonitoringMemberItem {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
  isLeader: boolean;
}

export interface GroupTitleMonitoringItem {
  groupId: string;
  groupName: string;
  isActive: boolean;
  academicCycle: {
    id: string;
    name: string;
  };
  memberCount: number;
  members: MonitoringMemberItem[];
  leaderName: string | null;
  advisorName: string | null;
  latestRoundNumber: number;
  latestSubmittedRoundId: string | null;
  latestStatus: TitleRoundStatus | "NOT_STARTED";
  approvedTitle: string | null;
  approvedAt: string | null;
  updatedAt: string;
}

export interface DraftSlotPayload {
  slotIndex: number;
  title: string;
  description: string;
}

export interface SaveTitleDraftPayload {
  groupId?: string;
  titles: DraftSlotPayload[];
}

export interface ListTitleRoundsParams {
  page: number;
  limit: number;
  status?: Exclude<TitleRoundStatus, "DRAFT">;
  cycleId?: string;
  search?: string;
  sortBy?: "submittedAt" | "roundNumber" | "status" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface TitleMonitoringParams {
  page: number;
  limit: number;
  cycleId?: string;
  status?: TitleRoundStatus | "NOT_STARTED";
  search?: string;
}

export interface SubmitTitleDecisionPayload {
  decisionType: TitleDecisionType;
  selectedTitleId?: string;
  feedback?: string;
  titleReviews?: {
    titleId: string;
    comment?: string;
  }[];
}
