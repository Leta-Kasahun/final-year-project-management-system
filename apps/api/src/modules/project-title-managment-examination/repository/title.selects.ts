import type { Prisma } from "../../../generated/prisma/client.js";

export const titleUserSummarySelect = {
  id: true,
  firstName: true,
  lastName: true,
  studentId: true,
} satisfies Prisma.UserSelect;

export const titleRoundInclude = {
  group: {
    select: {
      id: true,
      name: true,
      isActive: true,
      academicCycle: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
  createdBy: { select: titleUserSummarySelect },
  submittedBy: { select: titleUserSummarySelect },
  titles: {
    orderBy: { slotIndex: "asc" as const },
    include: {
      uploadedBy: { select: titleUserSummarySelect },
    },
  },
  decision: {
    include: {
      decidedBy: { select: titleUserSummarySelect },
    },
  },
} satisfies Prisma.TitleSubmissionRoundInclude;

export const monitoringGroupInclude = {
  academicCycle: {
    select: {
      id: true,
      name: true,
    },
  },
  members: {
    where: { leftAt: null },
    select: {
      isLeader: true,
      student: {
        select: {
          user: { select: { firstName: true, lastName: true } },
        },
      },
    },
  },
  advisorAssignments: {
    where: { endedAt: null },
    select: {
      advisor: {
        select: {
          user: { select: { firstName: true, lastName: true } },
        },
      },
    },
  },
  titleRounds: {
    orderBy: { roundNumber: "desc" as const },
    take: 1,
    include: {
      decision: {
        include: {
          selectedTitle: {
            select: { title: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ProjectGroupInclude;

export type TitleRoundRecord = Prisma.TitleSubmissionRoundGetPayload<{
  include: typeof titleRoundInclude;
}>;

export type MonitoringGroupRecord = Prisma.ProjectGroupGetPayload<{
  include: typeof monitoringGroupInclude;
}>;
