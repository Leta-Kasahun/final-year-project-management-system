import {
  GradeComponentType,
  type Prisma,
} from "../../../generated/prisma/client.js";
import {
  RESULT_STATUS,
  type FinalResultRecord,
  type ResultHistoryAction,
  type ResultHistoryRecord,
  type ResultSnapshot,
  type ResultStatus,
  type StudentPublishedResultRecord,
  type UpstreamGradingRecord,
} from "../types/index.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export const finalResultInclude = {
  studentUser: {
    select: {
      firstName: true,
      lastName: true,
      studentId: true,
    },
  },
  defenseRecord: {
    select: {
      approvedTitleId: true,
      approvedTitle: {
        select: {
          title: true,
        },
      },
    },
  },
} satisfies Prisma.FinalResultInclude;

export const upstreamGradeInclude = {
  student: {
    select: {
      id: true,
      userId: true,
      user: {
        select: {
          firstName: true,
          lastName: true,
          studentId: true,
          role: true,
          isActive: true,
        },
      },
    },
  },
  defenseRecord: {
    select: {
      academicCycleId: true,
      groupId: true,
      status: true,
      approvedTitleId: true,
      approvedTitle: {
        select: {
          title: true,
        },
      },
    },
  },
  components: {
    select: {
      component: true,
      score: true,
    },
  },
} satisfies Prisma.GradeInclude;

export type FinalResultRow = Prisma.FinalResultGetPayload<{
  include: typeof finalResultInclude;
}>;

export type UpstreamGradeRow = Prisma.GradeGetPayload<{
  include: typeof upstreamGradeInclude;
}>;

export type ResultHistoryRow = Prisma.ResultHistoryGetPayload<object>;

function toNumberOrNull(value: Prisma.Decimal | null): number | null {
  return value === null ? null : Number(value);
}

function formatFullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}

export function toFinalResultRecord(row: FinalResultRow): FinalResultRecord {
  return {
    id: row.id,
    gradeId: row.gradeId,
    defenseRecordId: row.defenseRecordId,
    academicCycleId: row.academicCycleId,
    groupId: row.groupId,
    approvedTitleId: row.defenseRecord.approvedTitleId,
    projectTitle: row.defenseRecord.approvedTitle?.title ?? null,
    studentProfileId: row.studentProfileId,
    studentUserId: row.studentUserId,
    universityStudentId: row.studentUser.studentId,
    studentName: formatFullName(
      row.studentUser.firstName,
      row.studentUser.lastName,
    ),
    sourceGradeVersion: row.sourceGradeVersion,
    documentationMark: toNumberOrNull(row.documentationMark),
    implementationMark: toNumberOrNull(row.implementationMark),
    proposalMark: toNumberOrNull(row.proposalMark),
    individualMark: toNumberOrNull(row.individualMark),
    totalMark: toNumberOrNull(row.totalMark),
    status: row.status as ResultStatus,
    version: row.version,
    finalizedById: row.finalizedById,
    finalizedAt: row.finalizedAt ? row.finalizedAt.toISOString() : null,
    publishedById: row.publishedById,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toUpstreamGradingRecord(
  row: UpstreamGradeRow,
): UpstreamGradingRecord {
  const scores: Record<GradeComponentType, number | null> = {
    DOCUMENTATION: null,
    IMPLEMENTATION: null,
    PROPOSAL: null,
    INDIVIDUAL: null,
  };

  for (const item of row.components) {
    scores[item.component] = toNumberOrNull(item.score);
  }

  return {
    gradeId: row.id,
    defenseRecordId: row.defenseRecordId,
    academicCycleId: row.academicCycleId,
    groupId: row.groupId,
    approvedTitleId: row.defenseRecord.approvedTitleId,
    projectTitle: row.defenseRecord.approvedTitle?.title ?? null,
    studentProfileId: row.student.id,
    studentUserId: row.student.userId,
    universityStudentId: row.student.user.studentId,
    studentName: formatFullName(
      row.student.user.firstName,
      row.student.user.lastName,
    ),
    examinerId: row.examinerId,
    documentationMark: scores.DOCUMENTATION,
    implementationMark: scores.IMPLEMENTATION,
    proposalMark: scores.PROPOSAL,
    individualMark: scores.INDIVIDUAL,
    gradeVersion: row.gradeVersion,
    sourceGradingStatus: row.status,
    defenseStatus: row.defenseRecord.status,
    defenseAcademicCycleId: row.defenseRecord.academicCycleId,
    defenseGroupId: row.defenseRecord.groupId,
    studentRole: row.student.user.role,
    studentIsActive: row.student.user.isActive,
  };
}

export function toResultSnapshot(record: FinalResultRecord): ResultSnapshot {
  return {
    documentationMark: record.documentationMark,
    implementationMark: record.implementationMark,
    proposalMark: record.proposalMark,
    individualMark: record.individualMark,
    totalMark: record.totalMark,
    status: record.status,
    version: record.version,
  };
}

export function toSnapshotJson(
  snapshot: ResultSnapshot,
): Prisma.InputJsonObject {
  return {
    documentationMark: snapshot.documentationMark,
    implementationMark: snapshot.implementationMark,
    proposalMark: snapshot.proposalMark,
    individualMark: snapshot.individualMark,
    totalMark: snapshot.totalMark,
    status: snapshot.status,
    version: snapshot.version,
  };
}

export function toResultHistoryRecord(
  row: ResultHistoryRow,
): ResultHistoryRecord {
  return {
    id: row.id,
    resultId: row.resultId,
    action: row.action as ResultHistoryAction,
    actorId: row.actorId,
    previousState: (row.previousState as ResultSnapshot | null) ?? null,
    newState: row.newState as unknown as ResultSnapshot,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
  };
}

export const studentPublishedResultInclude = {
  studentUser: {
    select: {
      firstName: true,
      lastName: true,
      studentId: true,
    },
  },
  academicCycle: {
    select: {
      name: true,
      startDate: true,
      endDate: true,
    },
  },
  group: {
    select: {
      name: true,
    },
  },
  defenseRecord: {
    select: {
      approvedTitle: {
        select: {
          title: true,
        },
      },
    },
  },
} satisfies Prisma.FinalResultInclude;

export type StudentPublishedResultRow = Prisma.FinalResultGetPayload<{
  include: typeof studentPublishedResultInclude;
}>;

export function toStudentPublishedResultRecord(
  row: StudentPublishedResultRow,
): StudentPublishedResultRecord {
  return {
    id: row.id,
    academicCycleName: row.academicCycle.name,
    academicCycleStartDate: row.academicCycle.startDate.toISOString(),
    academicCycleEndDate: row.academicCycle.endDate.toISOString(),
    groupName: row.group.name,
    projectTitle: row.defenseRecord.approvedTitle?.title ?? null,
    universityStudentId: row.studentUser.studentId,
    studentName: formatFullName(
      row.studentUser.firstName,
      row.studentUser.lastName,
    ),
    documentationMark: toNumberOrNull(row.documentationMark),
    implementationMark: toNumberOrNull(row.implementationMark),
    proposalMark: toNumberOrNull(row.proposalMark),
    individualMark: toNumberOrNull(row.individualMark),
    totalMark: toNumberOrNull(row.totalMark),
    status: RESULT_STATUS.PUBLISHED,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    advisorEvaluationBreakdown: (() => {
      const snap = row.advisorEvaluationSnapshot as
        | {
            cp1Mark?: number;
            cp2Mark?: number;
            cp3Mark?: number;
            cp4Mark?: number;
            cp5Mark?: number;
            cp6Mark?: number;
            individualMark?: number;
          }
        | null
        | undefined;
      if (
        !snap ||
        typeof snap.cp1Mark !== "number" ||
        typeof snap.cp2Mark !== "number" ||
        typeof snap.cp3Mark !== "number" ||
        typeof snap.cp4Mark !== "number" ||
        typeof snap.cp5Mark !== "number" ||
        typeof snap.cp6Mark !== "number" ||
        typeof snap.individualMark !== "number"
      ) {
        return null;
      }
      return {
        cp1Mark: snap.cp1Mark,
        cp2Mark: snap.cp2Mark,
        cp3Mark: snap.cp3Mark,
        cp4Mark: snap.cp4Mark,
        cp5Mark: snap.cp5Mark,
        cp6Mark: snap.cp6Mark,
        individualMark: snap.individualMark,
      };
    })(),
  };
}
