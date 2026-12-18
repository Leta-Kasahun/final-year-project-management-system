export const basicUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
} as const;

export const studentUserSelect = {
  ...basicUserSelect,
  studentId: true,
} as const;

export const proposalVersionInclude = {
  uploadedBy: { select: basicUserSelect },
} as const;

export const proposalReviewInclude = {
  reviewer: { select: basicUserSelect },
  version: { select: { id: true, versionNumber: true } },
} as const;

export const proposalSummaryInclude = {
  student: { select: studentUserSelect },
  currentVersion: { include: proposalVersionInclude },
  _count: { select: { versions: true, reviews: true } },
} as const;

export const proposalDetailInclude = {
  student: { select: studentUserSelect },
  currentVersion: { include: proposalVersionInclude },
  _count: { select: { versions: true, reviews: true } },
  versions: {
    orderBy: { versionNumber: "asc" as const },
    include: proposalVersionInclude,
  },
  reviews: {
    orderBy: { reviewedAt: "desc" as const },
    include: proposalReviewInclude,
  },
} as const;
