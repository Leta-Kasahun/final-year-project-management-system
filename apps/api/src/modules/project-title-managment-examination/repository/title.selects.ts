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
      id: true,
      isLeader: true,
      student: {
        select: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              studentId: true,
            },
          },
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
    select: {
      id: true,
      roundNumber: true,
      status: true,
      updatedAt: true,
      decision: {
        select: {
          decidedAt: true,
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
