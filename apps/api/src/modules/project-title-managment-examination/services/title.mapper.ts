import { TitleRoundStatus } from "../../../generated/prisma/client.js";
import type {
  MonitoringGroupRecord,
  TitleRoundRecord,
} from "../repository/index.js";
import type {
  GroupTitleMonitoringDto,
  ProjectTitleDto,
  TitleDecisionDto,
  TitleRoundDto,
  TitleUserSummaryDto,
} from "../types/index.js";

function toUserSummary(user: {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
}): TitleUserSummaryDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    studentId: user.studentId,
  };
}

export function toProjectTitleDto(
  record: TitleRoundRecord["titles"][number],
): ProjectTitleDto {
  return {
    id: record.id,
    roundId: record.roundId,
    slotIndex: record.slotIndex,
    title: record.title,
    description: record.description,
    status: record.status,
    reviewComment: record.reviewComment,
    fileName: record.fileName,
    mimeType: record.mimeType,
    fileSizeBytes: record.fileSizeBytes,
    hasFile: Boolean(record.filePath && record.fileName),
    uploadedBy: record.uploadedBy ? toUserSummary(record.uploadedBy) : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toTitleDecisionDto(
  decision: NonNullable<TitleRoundRecord["decision"]>,
): TitleDecisionDto {
  return {
    id: decision.id,
    roundId: decision.roundId,
    decisionType: decision.decisionType,
    selectedTitleId: decision.selectedTitleId,
    feedback: decision.feedback,
    decidedBy: toUserSummary(decision.decidedBy),
    decidedAt: decision.decidedAt.toISOString(),
  };
}

export function toTitleRoundDto(record: TitleRoundRecord): TitleRoundDto {
  return {
    id: record.id,
    groupId: record.groupId,
    roundNumber: record.roundNumber,
    status: record.status,
    group: {
      id: record.group.id,
      name: record.group.name,
      isActive: record.group.isActive,
      academicCycle: record.group.academicCycle,
    },
    createdBy: toUserSummary(record.createdBy),
    submittedBy: record.submittedBy ? toUserSummary(record.submittedBy) : null,
    submittedAt: record.submittedAt ? record.submittedAt.toISOString() : null,
    titles: record.titles.map(toProjectTitleDto),
    decision: record.decision ? toTitleDecisionDto(record.decision) : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toGroupMonitoringDto(
  group: MonitoringGroupRecord,
): GroupTitleMonitoringDto {
  const latestRound = group.titleRounds[0];
  const latestSubmittedRound = group.titleRounds.find(
    (round) => round.status !== TitleRoundStatus.DRAFT,
  );
  const members = [...group.members]
    .sort((a, b) => Number(b.isLeader) - Number(a.isLeader))
    .map((m) => ({
      id: m.student.user.id,
      firstName: m.student.user.firstName,
      lastName: m.student.user.lastName,
      studentId: m.student.user.studentId,
      isLeader: m.isLeader,
    }));
  const leader = members.find((m) => m.isLeader);
  const advisor = group.advisorAssignments[0]?.advisor.user;

  return {
    groupId: group.id,
    groupName: group.name,
    isActive: group.isActive,
    academicCycle: group.academicCycle,
    memberCount: members.length,
    members,
    leaderName: leader ? `${leader.firstName} ${leader.lastName}` : null,
    advisorName: advisor ? `${advisor.firstName} ${advisor.lastName}` : null,
    latestRoundNumber: latestRound?.roundNumber ?? 0,
    latestSubmittedRoundId: latestSubmittedRound?.id ?? null,
    latestStatus: latestRound?.status ?? "NOT_STARTED",
    approvedTitle:
      latestRound?.status === TitleRoundStatus.APPROVED_TITLE_SELECTED
        ? (latestRound.decision?.selectedTitle?.title ?? null)
        : null,
    approvedAt:
      latestRound?.status === TitleRoundStatus.APPROVED_TITLE_SELECTED &&
      latestRound.decision
        ? latestRound.decision.decidedAt.toISOString()
        : null,
    updatedAt: (latestRound?.updatedAt ?? group.updatedAt).toISOString(),
  };
}
