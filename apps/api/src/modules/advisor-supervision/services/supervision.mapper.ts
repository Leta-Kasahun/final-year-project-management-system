import {
  TaskStatus,
  WeeklyProgressAssessment,
  type WeeklyReportStatus,
} from "../../../generated/prisma/client.js";
import type {
  SupervisionEvaluationRecord,
  SupervisionFeedbackRecord,
  SupervisionGroupRecord,
  SupervisionProposalRecord,
  SupervisionReportDetailRecord,
  SupervisionReportSummaryRecord,
  SupervisionTaskRecord,
} from "../repository/index.js";
import type {
  AdvisorFeedbackDto,
  AssignedGroupSummary,
  ProposalSummary,
  StudentEvaluationDto,
  SupervisionTaskSummary,
  WeeklyReportDetail,
  WeeklyReportSummary,
} from "../types/index.js";

function fullName(user: { firstName: string; lastName: string }): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

function latestTimestamp(dates: readonly (Date | null)[]): Date | null {
  const timestamps = dates
    .filter((date): date is Date => date !== null)
    .map((date) => date.getTime());
  if (timestamps.length === 0) {
    return null;
  }
  return new Date(Math.max(...timestamps));
}

function mapProposal(
  proposal: SupervisionProposalRecord | undefined,
): ProposalSummary | null {
  if (!proposal) {
    return null;
  }
  return {
    id: proposal.id,
    status: proposal.status,
    submittedAt: proposal.submittedAt,
    fileName: proposal.currentVersion?.fileName ?? null,
    fileUrl: proposal.currentVersion?.fileUrl ?? null,
    versionNumber: proposal.currentVersion?.versionNumber ?? null,
  };
}

export function mapGroupSummary(
  record: SupervisionGroupRecord,
  proposal: SupervisionProposalRecord | undefined,
  now = new Date(),
): AssignedGroupSummary {
  const latestReport = record.weeklyReports[0] ?? null;
  const latestFeedback = record.advisorFeedbacks[0] ?? null;
  const tasks = record.tasks;

  const completed = tasks.filter(
    (task) => task.status === TaskStatus.COMPLETED,
  ).length;
  const overdue = tasks.filter(
    (task) =>
      task.status !== TaskStatus.COMPLETED &&
      task.deadline.getTime() < now.getTime(),
  ).length;
  const upcoming = tasks.filter(
    (task) =>
      task.status !== TaskStatus.COMPLETED &&
      task.deadline.getTime() >= now.getTime(),
  ).length;
  const approvedTitle =
    record.titleRounds[0]?.decision?.selectedTitle ?? null;
  const requiresAttention =
    overdue > 0 ||
    latestReport?.overallProgress === WeeklyProgressAssessment.AT_RISK ||
    latestReport?.overallProgress === WeeklyProgressAssessment.NEEDS_ATTENTION;

  return {
    id: record.id,
    name: record.name,
    isActive: record.isActive,
    academicCycle: record.academicCycle,
    members: record.members.map((member) => ({
      id: member.id,
      studentId: member.student.id,
      studentUserId: member.student.userId,
      firstName: member.student.user.firstName,
      lastName: member.student.user.lastName,
      studentNumber: member.student.user.studentId,
      isLeader: member.isLeader,
    })),
    approvedTitle: approvedTitle
      ? {
          id: approvedTitle.id,
          title: approvedTitle.title,
          description: approvedTitle.description,
          fileName: approvedTitle.fileName,
        }
      : null,
    proposal: mapProposal(proposal),
    taskProgress: {
      total: tasks.length,
      completed,
      upcoming,
      overdue,
    },
    latestReport: latestReport
      ? {
          id: latestReport.id,
          reportingWeek: latestReport.reportingWeek,
          status: latestReport.status,
          overallProgress: latestReport.overallProgress,
          updatedAt: latestReport.updatedAt,
        }
      : null,
    lastActivityAt: latestTimestamp([
      latestReport?.updatedAt ?? null,
      latestFeedback?.createdAt ?? null,
      ...tasks.map((task) => task.updatedAt),
    ]),
    requiresAttention,
  };
}

export function mapReportSummary(
  record: SupervisionReportSummaryRecord,
): WeeklyReportSummary {
  return {
    id: record.id,
    groupId: record.groupId,
    groupName: record.group.name,
    advisorUserId: record.advisor.user.id,
    advisorName: fullName(record.advisor.user),
    academicCycle: record.academicCycle,
    reportingWeek: record.reportingWeek,
    periodStart: record.periodStart,
    periodEnd: record.periodEnd,
    overallProgress: record.overallProgress,
    status: record.status,
    submittedAt: record.submittedAt,
    reviewedAt: record.reviewedAt,
    evaluatedStudents: record._count.evaluations,
    totalStudents: record.group.members.length,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function mapEvaluation(
  record: SupervisionEvaluationRecord,
): StudentEvaluationDto {
  return {
    id: record.id,
    studentId: record.studentId,
    student: record.student.user,
    completedWork: record.completedWork,
    incompleteWork: record.incompleteWork,
    accomplishments: record.accomplishments,
    challenges: record.challenges,
    rating: record.rating,
    feedback: record.feedback,
    comments: record.comments,
    report: {
      id: record.weeklyReport.id,
      reportingWeek: record.weeklyReport.reportingWeek,
      status: record.weeklyReport.status as WeeklyReportStatus,
    },
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function mapReportDetail(
  record: SupervisionReportDetailRecord,
): WeeklyReportDetail {
  return {
    ...mapReportSummary(record),
    advisorId: record.advisorId,
    accomplishments: record.accomplishments,
    incompleteWork: record.incompleteWork,
    challenges: record.challenges,
    recommendations: record.recommendations,
    overallAssessment: record.overallAssessment,
    reviewComments: record.reviewComments,
    reviewedBy: record.reviewedBy,
    evaluations: record.evaluations.map(mapEvaluation),
  };
}

export function mapTaskSummary(
  record: SupervisionTaskRecord,
  now = new Date(),
): SupervisionTaskSummary {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    reportingWeek: record.reportingWeek,
    deadline: record.deadline,
    priority: record.priority,
    status: record.status,
    isOverdue:
      record.status !== TaskStatus.COMPLETED &&
      record.deadline.getTime() < now.getTime(),
    latestPercentage: record.progress[0]?.percentage ?? null,
  };
}

export function mapFeedback(
  record: SupervisionFeedbackRecord,
): AdvisorFeedbackDto {
  return {
    id: record.id,
    groupId: record.groupId,
    groupName: record.group.name,
    advisorUserId: record.advisor.user.id,
    advisorName: fullName(record.advisor.user),
    student: record.student
      ? {
          id: record.student.id,
          firstName: record.student.user.firstName,
          lastName: record.student.user.lastName,
          studentId: record.student.user.studentId,
        }
      : null,
    weeklyReportId: record.weeklyReport?.id ?? null,
    reportingWeek: record.weeklyReport?.reportingWeek ?? null,
    content: record.content,
    type: record.type,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}
