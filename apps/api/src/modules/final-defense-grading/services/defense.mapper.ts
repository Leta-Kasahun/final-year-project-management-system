import {
  GradeComponentType,
  GradeStatus,
  type Prisma,
} from "../../../generated/prisma/client.js";
import type {
  DefenseDetailRecord,
  DefenseSummaryRecord,
  EligibleGroupRecord,
  defenseGradeInclude,
} from "../repository/index.js";
import {
  GRADE_COMPONENT_MAXIMA,
  type DefenseDetailDto,
  type DefenseGradeDto,
  type DefenseHistoryDto,
  type DefenseSummaryDto,
  type DefenseUserSummaryDto,
  type EligibleDefenseGroupDto,
  type GradeComponentDto,
  type M08DefenseGradeInput,
} from "../types/index.js";

type GradeRecord = Prisma.GradeGetPayload<{
  include: typeof defenseGradeInclude;
}>;

type ContractGradeRecord = GradeRecord & {
  defenseRecord: { approvedTitleId: string | null };
};

type ProposalSnapshot = {
  id: string;
  status: string;
  submittedAt: Date;
  currentVersion: {
    versionNumber: number;
    fileName: string;
  } | null;
} | null;

type HistoryRecord = DefenseDetailRecord["history"][number];

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function toUserSummary(user: {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  studentId: string | null;
}): DefenseUserSummaryDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    studentId: user.studentId,
  };
}

function getScoreMap(
  components: readonly {
    component: GradeComponentType;
    score: Prisma.Decimal | null;
  }[],
): Record<GradeComponentType, number | null> {
  const scores: Record<GradeComponentType, number | null> = {
    DOCUMENTATION: null,
    IMPLEMENTATION: null,
    PROPOSAL: null,
    INDIVIDUAL: null,
  };

  for (const item of components) {
    scores[item.component] = item.score === null ? null : Number(item.score);
  }

  return scores;
}

export function computeRawTotal(
  scores: Record<GradeComponentType, number | null>,
): number | null {
  const doc = scores.DOCUMENTATION;
  const impl = scores.IMPLEMENTATION;
  const prop = scores.PROPOSAL;
  const indiv = scores.INDIVIDUAL;

  if (doc === null || impl === null || prop === null || indiv === null) {
    return null;
  }

  return roundTwo(doc + impl + prop + indiv);
}

export function toGradeComponentDto(
  c: GradeRecord["components"][number],
): GradeComponentDto {
  return {
    id: c.id,
    component: c.component,
    maxScore: Number(c.maxScore) || GRADE_COMPONENT_MAXIMA[c.component],
    score: c.score === null ? null : Number(c.score),
    comments: c.comments,
    evaluator: toUserSummary(c.evaluator),
    evaluatedAt: c.evaluatedAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export function toDefenseGradeDto(grade: GradeRecord): DefenseGradeDto {
  const scores = getScoreMap(grade.components);
  return {
    id: grade.id,
    defenseRecordId: grade.defenseRecordId,
    academicCycleId: grade.academicCycleId,
    groupId: grade.groupId,
    studentProfileId: grade.studentId,
    studentUserId: grade.student.userId,
    student: toUserSummary(grade.student.user),
    examiner: toUserSummary(grade.examiner),
    status: grade.status,
    gradeVersion: grade.gradeVersion,
    comments: grade.comments,
    documentationMark: scores.DOCUMENTATION,
    implementationMark: scores.IMPLEMENTATION,
    proposalMark: scores.PROPOSAL,
    individualMark: scores.INDIVIDUAL,
    calculatedTotal: computeRawTotal(scores),
    components: grade.components.map(toGradeComponentDto),
    submittedAt: grade.submittedAt?.toISOString() ?? null,
    createdAt: grade.createdAt.toISOString(),
    updatedAt: grade.updatedAt.toISOString(),
  };
}

export function toDefenseHistoryDto(entry: HistoryRecord): DefenseHistoryDto {
  return {
    id: entry.id,
    defenseRecordId: entry.defenseRecordId,
    gradeId: entry.gradeId,
    action: entry.action,
    previousStatus: entry.previousStatus,
    newStatus: entry.newStatus,
    snapshot: entry.snapshot,
    reason: entry.reason,
    actor: toUserSummary(entry.actor),
    createdAt: entry.createdAt.toISOString(),
  };
}

export function toDefenseSummaryDto(
  record: DefenseSummaryRecord,
): DefenseSummaryDto {
  const submittedGradesCount = record.grades.filter(
    (g) => g.status === GradeStatus.SUBMITTED,
  ).length;
  const draftGradesCount = record.grades.filter(
    (g) => g.status === GradeStatus.DRAFT,
  ).length;

  return {
    id: record.id,
    groupId: record.groupId,
    groupName: record.group.name,
    academicCycle: record.academicCycle,
    approvedTitle: record.approvedTitle,
    examiner: record.examiner ? toUserSummary(record.examiner) : null,
    createdBy: toUserSummary(record.createdBy),
    defenseDate: record.defenseDate?.toISOString() ?? null,
    venue: record.venue,
    status: record.status,
    notes: record.notes,
    memberCount: record.group.members.length,
    submittedGradesCount,
    draftGradesCount,
    completedAt: record.completedAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toDefenseDetailDto(
  record: DefenseDetailRecord,
  proposal: ProposalSnapshot,
): DefenseDetailDto {
  const submittedGradesCount = record.grades.filter(
    (g) => g.status === GradeStatus.SUBMITTED,
  ).length;
  const draftGradesCount = record.grades.filter(
    (g) => g.status === GradeStatus.DRAFT,
  ).length;

  const srsDoc = record.group.documents[0] ?? null;
  const activeAdvisor = record.group.advisorAssignments[0]?.advisor.user ?? null;

  return {
    id: record.id,
    groupId: record.groupId,
    groupName: record.group.name,
    academicCycle: record.academicCycle,
    approvedTitle: record.approvedTitle
      ? { id: record.approvedTitle.id, title: record.approvedTitle.title }
      : null,
    examiner: record.examiner ? toUserSummary(record.examiner) : null,
    createdBy: toUserSummary(record.createdBy),
    defenseDate: record.defenseDate?.toISOString() ?? null,
    venue: record.venue,
    status: record.status,
    notes: record.notes,
    memberCount: record.group.members.length,
    submittedGradesCount,
    draftGradesCount,
    completedAt: record.completedAt?.toISOString() ?? null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    advisor: activeAdvisor ? toUserSummary(activeAdvisor) : null,
    members: record.group.members.map((m) => ({
      studentProfileId: m.student.id,
      userId: m.student.userId,
      firstName: m.student.user.firstName,
      lastName: m.student.user.lastName,
      username: m.student.user.username,
      studentId: m.student.user.studentId,
      isLeader: m.isLeader,
    })),
    materials: {
      approvedTitle: record.approvedTitle
        ? {
            id: record.approvedTitle.id,
            title: record.approvedTitle.title,
            description: record.approvedTitle.description,
            fileName: record.approvedTitle.fileName,
            hasFile: Boolean(record.approvedTitle.filePath),
          }
        : null,
      proposal: proposal
        ? {
            id: proposal.id,
            status: proposal.status,
            versionNumber: proposal.currentVersion?.versionNumber ?? null,
            fileName: proposal.currentVersion?.fileName ?? null,
            submittedAt: proposal.submittedAt.toISOString(),
          }
        : null,
      srsDocument: srsDoc
        ? {
            id: srsDoc.id,
            status: srsDoc.status,
            versionNumber: srsDoc.currentVersion?.versionNumber ?? null,
            fileName: srsDoc.currentVersion?.fileName ?? null,
            submittedAt: srsDoc.submittedAt?.toISOString() ?? null,
          }
        : null,
      repository: record.group.repositoryReference
        ? {
            id: record.group.repositoryReference.id,
            url: record.group.repositoryReference.url,
            isValidated: record.group.repositoryReference.isValidated,
            updatedAt: record.group.repositoryReference.updatedAt.toISOString(),
          }
        : null,
    },
    grades: record.grades.map(toDefenseGradeDto),
    history: record.history.map(toDefenseHistoryDto),
  };
}

export function toEligibleGroupDto(
  group: EligibleGroupRecord,
  proposalStatus: string | null,
): EligibleDefenseGroupDto {
  const approvedTitle = group.titleRounds[0]?.decision?.selectedTitle;
  const activeAdvisor = group.advisorAssignments[0]?.advisor.user ?? null;
  const activeDefense = group.defenseRecords[0] ?? null;

  return {
    groupId: group.id,
    groupName: group.name,
    academicCycle: group.academicCycle,
    approvedTitle: approvedTitle ?? { id: "", title: "Approved Title" },
    advisor: activeAdvisor ? toUserSummary(activeAdvisor) : null,
    memberCount: group.members.length,
    proposalStatus,
    srsStatus: group.documents[0]?.status ?? null,
    hasRepository: Boolean(group.repositoryReference),
    activeDefense: activeDefense
      ? {
          id: activeDefense.id,
          status: activeDefense.status,
          defenseDate: activeDefense.defenseDate?.toISOString() ?? null,
          venue: activeDefense.venue,
        }
      : null,
  };
}

export function toM08DefenseGradeInput(
  record: ContractGradeRecord,
): M08DefenseGradeInput {
  const scores = getScoreMap(record.components);
  return {
    defenseRecordId: record.defenseRecordId,
    academicCycleId: record.academicCycleId,
    projectId: record.defenseRecord.approvedTitleId ?? record.groupId,
    groupId: record.groupId,
    studentId: record.student.userId,
    studentProfileId: record.studentId,
    examinerId: record.examinerId,
    documentationMark: scores.DOCUMENTATION,
    implementationMark: scores.IMPLEMENTATION,
    proposalMark: scores.PROPOSAL,
    individualMark: scores.INDIVIDUAL,
    gradeVersion: record.gradeVersion,
    gradingStatus: record.status,
    comments: record.comments,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
