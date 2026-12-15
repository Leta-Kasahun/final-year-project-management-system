import type { Prisma } from "../../../generated/prisma/client.js";

export const defenseUserSummarySelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  studentId: true,
} satisfies Prisma.UserSelect;

export const defenseSummaryInclude = {
  academicCycle: {
    select: {
      id: true,
      name: true,
    },
  },
  group: {
    select: {
      id: true,
      name: true,
      members: {
        where: { leftAt: null },
        select: { id: true, studentId: true },
      },
    },
  },
  approvedTitle: {
    select: {
      id: true,
      title: true,
    },
  },
  examiner: {
    select: defenseUserSummarySelect,
  },
  createdBy: {
    select: defenseUserSummarySelect,
  },
  grades: {
    select: {
      id: true,
      status: true,
    },
  },
} satisfies Prisma.DefenseRecordInclude;

export const defenseGradeInclude = {
  student: {
    select: {
      id: true,
      userId: true,
      user: {
        select: defenseUserSummarySelect,
      },
    },
  },
  examiner: {
    select: defenseUserSummarySelect,
  },
  components: {
    include: {
      evaluator: {
        select: defenseUserSummarySelect,
      },
    },
    orderBy: { component: "asc" as const },
  },
} satisfies Prisma.GradeInclude;

export const defenseDetailInclude = {
  academicCycle: {
    select: {
      id: true,
      name: true,
    },
  },
  group: {
    select: {
      id: true,
      name: true,
      members: {
        where: { leftAt: null },
        orderBy: [{ isLeader: "desc" as const }, { joinedAt: "asc" as const }],
        select: {
          isLeader: true,
          student: {
            select: {
              id: true,
              userId: true,
              user: {
                select: defenseUserSummarySelect,
              },
            },
          },
        },
      },
      advisorAssignments: {
        where: { endedAt: null },
        take: 1,
        select: {
          advisor: {
            select: {
              user: {
                select: defenseUserSummarySelect,
              },
            },
          },
        },
      },
      documents: {
        where: { type: "SRS" as const },
        take: 1,
        include: {
          currentVersion: {
            select: {
              versionNumber: true,
              fileName: true,
              uploadedAt: true,
            },
          },
        },
      },
      repositoryReference: {
        select: {
          id: true,
          url: true,
          isValidated: true,
          updatedAt: true,
        },
      },
    },
  },
  approvedTitle: {
    select: {
      id: true,
      title: true,
      description: true,
      fileName: true,
      filePath: true,
    },
  },
  examiner: {
    select: defenseUserSummarySelect,
  },
  createdBy: {
    select: defenseUserSummarySelect,
  },
  grades: {
    include: defenseGradeInclude,
    orderBy: { createdAt: "asc" as const },
  },
  history: {
    include: {
      actor: {
        select: defenseUserSummarySelect,
      },
    },
    orderBy: { createdAt: "desc" as const },
  },
} satisfies Prisma.DefenseRecordInclude;

export const eligibleGroupInclude = {
  academicCycle: {
    select: {
      id: true,
      name: true,
    },
  },
  members: {
    where: { leftAt: null },
    select: { id: true },
  },
  advisorAssignments: {
    where: { endedAt: null },
    take: 1,
    select: {
      advisor: {
        select: {
          user: {
            select: defenseUserSummarySelect,
          },
        },
      },
    },
  },
  titleRounds: {
    where: { status: "APPROVED_TITLE_SELECTED" as const },
    take: 1,
    include: {
      decision: {
        include: {
          selectedTitle: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      },
    },
  },
  documents: {
    where: { type: "SRS" as const },
    take: 1,
    select: { status: true },
  },
  repositoryReference: {
    select: { id: true },
  },
  defenseRecords: {
    where: { status: { not: "CANCELLED" as const } },
    orderBy: { createdAt: "desc" as const },
    take: 1,
    select: {
      id: true,
      status: true,
      defenseDate: true,
      venue: true,
    },
  },
} satisfies Prisma.ProjectGroupInclude;

export type DefenseSummaryRecord = Prisma.DefenseRecordGetPayload<{
  include: typeof defenseSummaryInclude;
}>;

export type DefenseDetailRecord = Prisma.DefenseRecordGetPayload<{
  include: typeof defenseDetailInclude;
}>;

export type EligibleGroupRecord = Prisma.ProjectGroupGetPayload<{
  include: typeof eligibleGroupInclude;
}>;
