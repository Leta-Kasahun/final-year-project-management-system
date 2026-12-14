import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  TaskStatus,
  UserRole,
  WeeklyProgressAssessment,
  WeeklyReportStatus,
} from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
} from "../../../shared/index.js";
import {
  createWeeklyReportBodySchema,
  listWeeklyReportsQuerySchema,
  saveEvaluationsBodySchema,
  updateWeeklyReportBodySchema,
} from "../schemas/index.js";
import {
  advisorQueryRepository,
  weeklyReportRepository,
} from "../repository/index.js";
import { assertReportComplete } from "../services/report-completeness.js";
import { reportLifecycle } from "../services/report-lifecycle.js";
import { supervisionService } from "../services/supervision.service.js";

const ADVISOR_USER_ID = "11111111-1111-4111-8111-111111111111";
const ADVISOR_ID = "33333333-3333-4333-8333-333333333333";
const OTHER_ADVISOR_ID = "44444444-4444-4444-8444-444444444444";
const GROUP_ID = "55555555-5555-4555-8555-555555555555";
const CYCLE_ID = "66666666-6666-4666-8666-666666666666";
const REPORT_ID = "77777777-7777-4777-8777-777777777777";
const STUDENT_ID = "88888888-8888-4888-8888-888888888888";
const OTHER_STUDENT_ID = "99999999-9999-4999-8999-999999999999";
const DEPARTMENT_HEAD_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const advisorCtx = {
  actorId: ADVISOR_USER_ID,
  actorRole: UserRole.ADVISOR,
  ipAddress: null,
  userAgent: null,
};

const departmentHeadCtx = {
  actorId: DEPARTMENT_HEAD_USER_ID,
  actorRole: UserRole.DEPARTMENT_HEAD,
  ipAddress: null,
  userAgent: null,
};

function evaluationRecord(studentId: string, rating: number | null = null) {
  return {
    id: "eval-1",
    studentId,
    completedWork: null,
    incompleteWork: null,
    accomplishments: null,
    challenges: null,
    rating,
    feedback: "Good progress this week",
    comments: null,
    createdAt: new Date("2026-12-10T10:00:00.000Z"),
    updatedAt: new Date("2026-12-10T10:00:00.000Z"),
    student: {
      user: {
        id: studentId,
        firstName: "Student",
        lastName: "One",
        studentId: "UGR/0001/15",
        username: "student.one",
      },
    },
    weeklyReport: {
      id: REPORT_ID,
      reportingWeek: 5,
      status: WeeklyReportStatus.DRAFT,
    },
  };
}

type ReportRecord = NonNullable<
  Awaited<ReturnType<typeof weeklyReportRepository.findById>>
>;

function buildReport(
  overrides: Partial<ReportRecord> = {},
): ReportRecord {
  return {
    id: REPORT_ID,
    groupId: GROUP_ID,
    reportingWeek: 5,
    periodStart: null,
    periodEnd: null,
    overallProgress: WeeklyProgressAssessment.ON_TRACK,
    status: WeeklyReportStatus.DRAFT,
    submittedAt: null,
    reviewedAt: null,
    createdAt: new Date("2026-12-08T10:00:00.000Z"),
    updatedAt: new Date("2026-12-08T10:00:00.000Z"),
    group: {
      id: GROUP_ID,
      name: "Group Alpha",
      members: [{ id: "member-1", student: { id: STUDENT_ID } }],
    },
    advisor: {
      id: ADVISOR_ID,
      user: {
        id: ADVISOR_USER_ID,
        firstName: "Ada",
        lastName: "Advisor",
        studentId: null,
        username: "ada.advisor",
      },
    },
    academicCycle: { id: CYCLE_ID, name: "2026/27" },
    _count: { evaluations: 1 },
    advisorId: ADVISOR_ID,
    academicCycleId: CYCLE_ID,
    accomplishments: "Implemented the API",
    incompleteWork: "Testing",
    challenges: "Limited time",
    recommendations: "Focus on tests",
    overallAssessment: "On track",
    reviewComments: null,
    reviewedBy: null,
    evaluations: [evaluationRecord(STUDENT_ID)],
    ...overrides,
  } as unknown as ReportRecord;
}

type GroupRecord = NonNullable<
  Awaited<ReturnType<typeof advisorQueryRepository.findAssignedGroup>>
>;

function buildGroup(overrides: Partial<GroupRecord> = {}): GroupRecord {
  return {
    id: GROUP_ID,
    name: "Group Alpha",
    isActive: true,
    academicCycle: { id: CYCLE_ID, name: "2026/27" },
    members: [
      {
        id: "member-1",
        isLeader: true,
        student: {
          id: STUDENT_ID,
          userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          user: {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            firstName: "Student",
            lastName: "One",
            studentId: "UGR/0001/15",
            username: "student.one",
          },
        },
      },
    ],
    advisorAssignments: [
      {
        advisor: {
          id: ADVISOR_ID,
          user: {
            id: ADVISOR_USER_ID,
            firstName: "Ada",
            lastName: "Advisor",
            studentId: null,
            username: "ada.advisor",
          },
        },
      },
    ],
    titleRounds: [],
    weeklyReports: [],
    advisorFeedbacks: [],
    tasks: [],
    ...overrides,
  } as unknown as GroupRecord;
}

describe("Module 7: Advisor Supervision & Weekly Evaluation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("schemas", () => {
    it("accepts a valid weekly report payload", () => {
      const parsed = createWeeklyReportBodySchema.safeParse({
        groupId: GROUP_ID,
        reportingWeek: 5,
        accomplishments: "API implemented",
      });
      expect(parsed.success).toBe(true);
    });

    it("rejects reporting weeks outside 1-52", () => {
      expect(
        createWeeklyReportBodySchema.safeParse({
          groupId: GROUP_ID,
          reportingWeek: 0,
        }).success,
      ).toBe(false);
      expect(
        createWeeklyReportBodySchema.safeParse({
          groupId: GROUP_ID,
          reportingWeek: 53,
        }).success,
      ).toBe(false);
    });

    it("rejects an empty update payload", () => {
      expect(updateWeeklyReportBodySchema.safeParse({}).success).toBe(false);
    });

    it("applies default pagination to the report list query", () => {
      const parsed = listWeeklyReportsQuerySchema.parse({});
      expect(parsed.page).toBe(1);
      expect(parsed.limit).toBe(20);
    });

    it("requires feedback text for each evaluation", () => {
      expect(
        saveEvaluationsBodySchema.safeParse({
          evaluations: [{ studentId: STUDENT_ID, feedback: "   " }],
        }).success,
      ).toBe(false);
    });
  });

  describe("report completeness", () => {
    it("passes when the report and every active student are complete", () => {
      expect(() =>
        assertReportComplete({
          report: buildReport(),
          activeStudentIds: [STUDENT_ID],
          evaluations: [
            { studentId: STUDENT_ID, feedback: "Good", rating: null },
          ],
        }),
      ).not.toThrow();
    });

    it("rejects a report missing narrative fields", () => {
      expect(() =>
        assertReportComplete({
          report: buildReport({ challenges: "  " }),
          activeStudentIds: [STUDENT_ID],
          evaluations: [{ studentId: STUDENT_ID, feedback: "Good", rating: null }],
        }),
      ).toThrow(BadRequestError);
    });

    it("rejects a report where an active student has no evaluation", () => {
      expect(() =>
        assertReportComplete({
          report: buildReport(),
          activeStudentIds: [STUDENT_ID, OTHER_STUDENT_ID],
          evaluations: [{ studentId: STUDENT_ID, feedback: "Good", rating: null }],
        }),
      ).toThrow(/Every active group member must have an evaluation/);
    });
  });

  describe("report lifecycle", () => {
    it("allows draft -> submitted -> reviewed only", () => {
      expect(
        reportLifecycle.canTransition(
          WeeklyReportStatus.DRAFT,
          WeeklyReportStatus.SUBMITTED,
        ),
      ).toBe(true);
      expect(
        reportLifecycle.canTransition(
          WeeklyReportStatus.SUBMITTED,
          WeeklyReportStatus.REVIEWED,
        ),
      ).toBe(true);
      expect(
        reportLifecycle.canTransition(
          WeeklyReportStatus.REVIEWED,
          WeeklyReportStatus.SUBMITTED,
        ),
      ).toBe(false);
    });

    it("only allows edits while the report is a draft", () => {
      expect(() =>
        reportLifecycle.assertEditable(WeeklyReportStatus.SUBMITTED),
      ).toThrow(ConflictError);
    });
  });

  describe("authorization", () => {
    it("prevents an advisor from reading another advisor's report", async () => {
      vi.spyOn(advisorQueryRepository, "findAdvisorByUserId").mockResolvedValue({
        id: ADVISOR_ID,
        userId: ADVISOR_USER_ID,
      });
      vi.spyOn(weeklyReportRepository, "findById").mockResolvedValue(
        buildReport({ advisorId: OTHER_ADVISOR_ID }),
      );

      await expect(
        supervisionService.getReportById(REPORT_ID, advisorCtx),
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it("allows the department head to read any report", async () => {
      vi.spyOn(weeklyReportRepository, "findById").mockResolvedValue(
        buildReport(),
      );

      const report = await supervisionService.getReportById(
        REPORT_ID,
        departmentHeadCtx,
      );
      expect(report.id).toBe(REPORT_ID);
    });

    it("rejects evaluations for a student outside the group", async () => {
      vi.spyOn(advisorQueryRepository, "findAdvisorByUserId").mockResolvedValue({
        id: ADVISOR_ID,
        userId: ADVISOR_USER_ID,
      });
      vi.spyOn(weeklyReportRepository, "findById").mockResolvedValue(
        buildReport(),
      );

      await expect(
        supervisionService.saveEvaluations(
          REPORT_ID,
          {
            evaluations: [
              { studentId: OTHER_STUDENT_ID, feedback: "Not a member" },
            ],
          },
          advisorCtx,
        ),
      ).rejects.toBeInstanceOf(BadRequestError);
    });

    it("rejects duplicate weekly reports for the same group and week", async () => {
      vi.spyOn(advisorQueryRepository, "findAdvisorByUserId").mockResolvedValue({
        id: ADVISOR_ID,
        userId: ADVISOR_USER_ID,
      });
      vi.spyOn(advisorQueryRepository, "findAssignedGroup").mockResolvedValue(
        buildGroup(),
      );
      vi.spyOn(
        weeklyReportRepository,
        "findExistingForWeek",
      ).mockResolvedValue({ id: REPORT_ID, reportingWeek: 5 });

      await expect(
        supervisionService.createReport(
          {
            groupId: GROUP_ID,
            reportingWeek: 5,
          },
          advisorCtx,
        ),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it("lets the department head review a submitted report", async () => {
      vi.spyOn(weeklyReportRepository, "findById").mockResolvedValue(
        buildReport({
          status: WeeklyReportStatus.SUBMITTED,
          submittedAt: new Date("2026-12-09T10:00:00.000Z"),
        }),
      );
      const reviewedRecord = buildReport({
        status: WeeklyReportStatus.REVIEWED,
        reviewedAt: new Date("2026-12-10T10:00:00.000Z"),
        reviewComments: "Looks good",
        reviewedBy: {
          id: DEPARTMENT_HEAD_USER_ID,
          firstName: "Head",
          lastName: "Department",
          studentId: null,
          username: "dept.head",
        },
      });
      vi.spyOn(weeklyReportRepository, "review").mockResolvedValue(
        reviewedRecord,
      );

      const report = await supervisionService.reviewReport(
        REPORT_ID,
        { reviewComments: "Looks good" },
        departmentHeadCtx,
      );
      expect(report.status).toBe(WeeklyReportStatus.REVIEWED);
      expect(weeklyReportRepository.review).toHaveBeenCalledWith(
        REPORT_ID,
        DEPARTMENT_HEAD_USER_ID,
        "Looks good",
        expect.objectContaining({ actorRole: UserRole.DEPARTMENT_HEAD }),
      );
    });
  });

  describe("task progress mapping", () => {
    it("marks groups with overdue tasks as requiring attention", async () => {
      vi.spyOn(advisorQueryRepository, "findAdvisorByUserId").mockResolvedValue({
        id: ADVISOR_ID,
        userId: ADVISOR_USER_ID,
      });
      vi.spyOn(advisorQueryRepository, "findAssignedGroups").mockResolvedValue([
        buildGroup({
          tasks: [
            {
              status: TaskStatus.IN_PROGRESS,
              deadline: new Date("2026-01-01T00:00:00.000Z"),
              updatedAt: new Date("2026-01-01T00:00:00.000Z"),
            },
          ],
        }),
      ]);
      vi.spyOn(
        advisorQueryRepository,
        "findProposalsForGroups",
      ).mockResolvedValue([]);
      vi.spyOn(
        weeklyReportRepository,
        "countByStatusForAdvisor",
      ).mockResolvedValue({ draft: 0, submitted: 0, reviewed: 0 });

      const overview = await supervisionService.getAdvisorOverview(advisorCtx);
      expect(overview.stats.overdueTasks).toBe(1);
      expect(overview.stats.groupsRequiringAttention).toBe(1);
      expect(overview.groups[0]?.taskProgress.overdue).toBe(1);
      expect(overview.groups[0]?.taskProgress.total).toBe(1);
    });
  });

  describe("rating configuration", () => {
    it("keeps ratings optional when the scale is disabled", () => {
      expect(supervisionService.getConfig().ratingScale.enabled).toBe(false);
    });
  });
});
