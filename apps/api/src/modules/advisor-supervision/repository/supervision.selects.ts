import type { Prisma } from "../../../generated/prisma/client.js";

export const supervisionUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  studentId: true,
  username: true,
} satisfies Prisma.UserSelect;

export const supervisionStudentUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  studentId: true,
  username: true,
} satisfies Prisma.UserSelect;

export const supervisionEvaluationSelect = {
  id: true,
  studentId: true,
  completedWork: true,
  incompleteWork: true,
  accomplishments: true,
  challenges: true,
  rating: true,
  feedback: true,
  comments: true,
  createdAt: true,
  updatedAt: true,
  student: {
    select: {
      user: { select: supervisionUserSelect },
    },
  },
  weeklyReport: {
    select: { id: true, reportingWeek: true, status: true },
  },
} satisfies Prisma.StudentEvaluationSelect;

export const supervisionReportSummarySelect = {
  id: true,
  groupId: true,
  reportingWeek: true,
  periodStart: true,
  periodEnd: true,
  overallProgress: true,
  status: true,
  submittedAt: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  group: {
    select: {
      id: true,
      name: true,
      members: {
        where: { leftAt: null },
        select: { id: true },
      },
    },
  },
  advisor: {
    select: {
      id: true,
      user: { select: supervisionUserSelect },
    },
  },
  academicCycle: { select: { id: true, name: true } },
  _count: { select: { evaluations: true } },
} satisfies Prisma.WeeklyReportSelect;

export const supervisionReportDetailSelect = {
  ...supervisionReportSummarySelect,
  advisorId: true,
  academicCycleId: true,
  accomplishments: true,
  incompleteWork: true,
  challenges: true,
  recommendations: true,
  overallAssessment: true,
  reviewComments: true,
  reviewedBy: { select: supervisionUserSelect },
  group: {
    select: {
      id: true,
      name: true,
      members: {
        where: { leftAt: null },
        select: {
          id: true,
          student: { select: { id: true } },
        },
      },
    },
  },
  evaluations: {
    select: supervisionEvaluationSelect,
    orderBy: { createdAt: "asc" },
  },
} satisfies Prisma.WeeklyReportSelect;

export const supervisionGroupSummarySelect = {
  id: true,
  name: true,
  isActive: true,
  academicCycle: { select: { id: true, name: true } },
  members: {
    where: { leftAt: null },
    orderBy: [{ isLeader: "desc" as const }, { joinedAt: "asc" as const }],
    select: {
      id: true,
      isLeader: true,
      student: {
        select: {
          id: true,
          userId: true,
          user: { select: supervisionStudentUserSelect },
        },
      },
    },
  },
  advisorAssignments: {
    where: { endedAt: null },
    select: {
      advisor: {
        select: {
          id: true,
          user: { select: supervisionUserSelect },
        },
      },
    },
  },
  titleRounds: {
    where: { status: "APPROVED_TITLE_SELECTED" },
    orderBy: { roundNumber: "desc" as const },
    take: 1,
    select: {
      decision: {
        select: {
          selectedTitle: {
            select: {
              id: true,
              title: true,
              description: true,
              fileName: true,
            },
          },
        },
      },
    },
  },
  weeklyReports: {
    orderBy: { updatedAt: "desc" as const },
    take: 1,
    select: {
      id: true,
      reportingWeek: true,
      status: true,
      overallProgress: true,
      updatedAt: true,
    },
  },
  advisorFeedbacks: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
    select: { createdAt: true },
  },
  tasks: {
    select: {
      status: true,
      deadline: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.ProjectGroupSelect;

export const supervisionTaskSelect = {
  id: true,
  title: true,
  description: true,
  reportingWeek: true,
  deadline: true,
  priority: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  progress: {
    select: { percentage: true },
    where: { percentage: { not: null } },
    orderBy: { createdAt: "desc" as const },
    take: 1,
  },
} satisfies Prisma.TaskSelect;

export const supervisionFeedbackSelect = {
  id: true,
  groupId: true,
  content: true,
  type: true,
  createdAt: true,
  updatedAt: true,
  group: { select: { id: true, name: true } },
  advisor: {
    select: {
      id: true,
      user: { select: supervisionUserSelect },
    },
  },
  student: {
    select: {
      id: true,
      user: { select: supervisionUserSelect },
    },
  },
  weeklyReport: { select: { id: true, reportingWeek: true } },
} satisfies Prisma.AdvisorFeedbackSelect;

export const supervisionProposalSelect = {
  id: true,
  groupId: true,
  studentId: true,
  status: true,
  submittedAt: true,
  currentVersion: {
    select: {
      fileUrl: true,
      fileName: true,
      versionNumber: true,
    },
  },
} satisfies Prisma.ProposalSelect;

export type SupervisionGroupRecord = Prisma.ProjectGroupGetPayload<{
  select: typeof supervisionGroupSummarySelect;
}>;

export type SupervisionTaskRecord = Prisma.TaskGetPayload<{
  select: typeof supervisionTaskSelect;
}>;

export type SupervisionReportSummaryRecord = Prisma.WeeklyReportGetPayload<{
  select: typeof supervisionReportSummarySelect;
}>;

export type SupervisionReportDetailRecord = Prisma.WeeklyReportGetPayload<{
  select: typeof supervisionReportDetailSelect;
}>;

export type SupervisionEvaluationRecord =
  Prisma.StudentEvaluationGetPayload<{
    select: typeof supervisionEvaluationSelect;
  }>;

export type SupervisionFeedbackRecord = Prisma.AdvisorFeedbackGetPayload<{
  select: typeof supervisionFeedbackSelect;
}>;

export type SupervisionProposalRecord = Prisma.ProposalGetPayload<{
  select: typeof supervisionProposalSelect;
}>;
