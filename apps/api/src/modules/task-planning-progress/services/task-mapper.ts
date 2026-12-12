import { TaskStatus } from "../../../generated/prisma/client.js";
import type { TaskDetailRecord, TaskSummaryRecord } from "../repository/index.js";
import type {
  TaskAssignmentItem,
  TaskDetail,
  TaskSummary,
} from "../types/index.js";

function computeIsOverdue(status: TaskStatus, deadline: Date, now: Date): boolean {
  return status !== TaskStatus.COMPLETED && deadline.getTime() < now.getTime();
}

function mapAssignments(
  assignments: TaskSummaryRecord["assignments"],
): TaskAssignmentItem[] {
  return assignments.map((assignment) => ({
    id: assignment.id,
    groupMemberId: assignment.groupMemberId,
    assignedAt: assignment.assignedAt,
    student: assignment.groupMember.student.user,
  }));
}

export function mapTaskSummary(record: TaskSummaryRecord, now = new Date()): TaskSummary {
  const latestWithPercentage = record.progress.find(
    (entry) => entry.percentage !== null,
  );

  return {
    id: record.id,
    groupId: record.groupId,
    groupName: record.group.name,
    title: record.title,
    description: record.description,
    reportingWeek: record.reportingWeek,
    deadline: record.deadline,
    priority: record.priority,
    status: record.status,
    isOverdue: computeIsOverdue(record.status, record.deadline, now),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    createdBy: record.createdBy,
    assignments: mapAssignments(record.assignments),
    progressCount: record.progress.length,
    latestPercentage: latestWithPercentage?.percentage ?? null,
  };
}

export function mapTaskDetail(record: TaskDetailRecord, now = new Date()): TaskDetail {
  const summary = mapTaskSummary(record, now);
  return {
    ...summary,
    progress: record.progress,
    history: record.history,
  };
}
