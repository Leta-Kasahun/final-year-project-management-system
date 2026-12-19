import { NotificationType, UserRole } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { onDomainEvent } from "../../../shared/index.js";
import { notificationService } from "../services/notification.service.js";
import {
  getActiveAdvisorName,
  getActiveAdvisorUserIds,
  getActiveGroupMemberUserIds,
  getActiveUserIdsByRole,
  getGroupDisplayName,
  getGroupLeaderName,
  getUserFullName,
} from "./notification-recipients.helper.js";

let registered = false;

function dedupe(ids: readonly string[]): string[] {
  return Array.from(new Set(ids.filter(Boolean)));
}

function actorMeta(actorName?: string) {
  return actorName ? { actorName } : {};
}

export function registerNotificationEventHandlers(): void {
  if (registered) return;
  registered = true;

  onDomainEvent("group:member-added", async (payload) => {
    const actorName = await getUserFullName(payload.studentUserId);
    await notificationService.createNotification({
      recipientId: payload.studentUserId,
      type: NotificationType.ANNOUNCEMENT,
      title: "Added to project group",
      message: `You have been added to ${payload.groupName}.`,
      metadata: {
        category: "GROUP",
        entityId: payload.groupId,
        href: "/dashboard/my-groups",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("group:advisor-assigned", async (payload) => {
    const actorName = await getUserFullName(payload.advisorUserId);
    await notificationService.createNotification({
      recipientId: payload.advisorUserId,
      type: NotificationType.ANNOUNCEMENT,
      title: "Assigned as project advisor",
      message: `You have been assigned to advise ${payload.groupName}.`,
      metadata: {
        category: "GROUP",
        entityId: payload.groupId,
        href: "/dashboard/advisor",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("title:round-submitted", async (payload) => {
    const [examinerIds, groupName, actorName] = await Promise.all([
      getActiveUserIdsByRole(UserRole.EXAMINER_COMMITTEE),
      getGroupDisplayName(payload.groupId),
      getGroupLeaderName(payload.groupId),
    ]);
    if (examinerIds.length === 0) return;

    await notificationService.notifyUsers({
      recipientIds: examinerIds,
      type: NotificationType.TITLE_DECISION,
      title: "New title submission for review",
      message: `${groupName} submitted round ${payload.roundNumber} project titles for review.`,
      metadata: {
        category: "TITLE",
        entityId: payload.roundId,
        href: "/dashboard/examiner/titles",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("title:round-decided", async (payload) => {
    const [memberIds, groupName, decision] = await Promise.all([
      getActiveGroupMemberUserIds(payload.groupId),
      getGroupDisplayName(payload.groupId),
      prisma.titleDecision.findUnique({
        where: { roundId: payload.roundId },
        select: { decidedBy: { select: { firstName: true, lastName: true } } },
      }),
    ]);
    if (memberIds.length === 0) return;

    const actorName = decision?.decidedBy
      ? `${decision.decidedBy.firstName} ${decision.decidedBy.lastName}`.trim()
      : undefined;
    const approved = payload.decisionType === "APPROVED";

    await notificationService.notifyUsers({
      recipientIds: memberIds,
      type: NotificationType.TITLE_DECISION,
      title: approved
        ? "Project title approved"
        : "Project titles require resubmission",
      message: approved
        ? `Approved title for ${groupName}: "${payload.approvedTitle ?? "selected title"}".`
        : `All submitted titles for ${groupName} were rejected. Please submit new titles.`,
      metadata: {
        category: "TITLE",
        entityId: payload.roundId,
        href: "/dashboard/student/titles",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("proposal:submitted", async (payload) => {
    const [committeeIds, advisorIds, groupName, actorName] = await Promise.all([
      getActiveUserIdsByRole(UserRole.PROPOSAL_COMMITTEE),
      getActiveAdvisorUserIds(payload.groupId),
      getGroupDisplayName(payload.groupId),
      getGroupLeaderName(payload.groupId),
    ]);
    const recipientIds = dedupe([...committeeIds, ...advisorIds]);
    if (recipientIds.length === 0) return;

    await notificationService.notifyUsers({
      recipientIds,
      type: NotificationType.PROPOSAL_DECISION,
      title: payload.isRevision
        ? "Revised project proposal submitted"
        : "New project proposal submitted",
      message: payload.isRevision
        ? `${groupName} submitted a revised project proposal for review.`
        : `${groupName} submitted a project proposal for review.`,
      metadata: {
        category: "PROPOSAL",
        entityId: payload.proposalId,
        href: "/dashboard/proposals/review",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("proposal:reviewed", async (payload) => {
    const [recipientIds, latestReview] = await Promise.all([
      payload.groupId
        ? getActiveGroupMemberUserIds(payload.groupId)
        : Promise.resolve([payload.studentId]),
      prisma.proposalReview.findFirst({
        where: { proposalId: payload.proposalId },
        orderBy: { reviewedAt: "desc" },
        select: { reviewer: { select: { firstName: true, lastName: true } } },
      }),
    ]);
    if (recipientIds.length === 0) return;

    const actorName = latestReview?.reviewer
      ? `${latestReview.reviewer.firstName} ${latestReview.reviewer.lastName}`.trim()
      : undefined;
    const isRevision = payload.decision === "REQUEST_REVISION";
    const isApproved = payload.decision === "APPROVE";

    await notificationService.notifyUsers({
      recipientIds,
      type: isRevision
        ? NotificationType.REVISION_REQUESTED
        : NotificationType.PROPOSAL_DECISION,
      title: isApproved
        ? "Project proposal approved"
        : isRevision
          ? "Proposal revision requested"
          : "Project proposal rejected",
      message: isApproved
        ? "Your group's project proposal has been approved. You can now open the project workspace."
        : isRevision
          ? "Changes were requested on your project proposal. Please review the comments and upload a revised PDF."
          : "Your project proposal was rejected. Open your proposal page to view the review comments.",
      metadata: {
        category: "PROPOSAL",
        entityId: payload.proposalId,
        href: "/dashboard/proposals/my-proposal",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("workspace:srs-submitted", async (payload) => {
    const [advisorIds, groupName, actorName] = await Promise.all([
      getActiveAdvisorUserIds(payload.groupId),
      getGroupDisplayName(payload.groupId),
      getGroupLeaderName(payload.groupId),
    ]);
    if (advisorIds.length === 0) return;

    await notificationService.notifyUsers({
      recipientIds: advisorIds,
      type: NotificationType.PROPOSAL_DECISION,
      title: "SRS document submitted",
      message: `${groupName} submitted SRS version ${payload.versionNumber} for review.`,
      metadata: {
        category: "WORKSPACE",
        entityId: payload.groupId,
        href: "/dashboard/advisor/workspace",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("workspace:srs-reviewed", async (payload) => {
    const [memberIds, actorName] = await Promise.all([
      getActiveGroupMemberUserIds(payload.groupId),
      getActiveAdvisorName(payload.groupId),
    ]);
    if (memberIds.length === 0) return;

    const isRevision = payload.status === "REVISION_REQUESTED";
    const isApproved = payload.status === "APPROVED";

    await notificationService.notifyUsers({
      recipientIds: memberIds,
      type: isRevision
        ? NotificationType.REVISION_REQUESTED
        : NotificationType.PROPOSAL_DECISION,
      title: isApproved
        ? "SRS document approved"
        : isRevision
          ? "SRS revision requested"
          : "SRS document under review",
      message: isApproved
        ? "Your group's SRS document has been approved."
        : isRevision
          ? "Your advisor requested revisions on your SRS document."
          : "Your advisor started reviewing your SRS document.",
      metadata: {
        category: "WORKSPACE",
        entityId: payload.groupId,
        href: "/dashboard/workspace",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("task:assigned", async (payload) => {
    const actorName = await getGroupLeaderName(payload.groupId);
    await notificationService.createNotification({
      recipientId: payload.assigneeUserId,
      type: NotificationType.TASK_PLAN_CHANGED,
      title: "New task assigned",
      message: `You were assigned task: ${payload.taskTitle}.`,
      metadata: {
        category: "TASK",
        entityId: payload.taskId,
        href: "/dashboard/tasks",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("task:feedback-added", async (payload) => {
    const [memberIds, actorName] = await Promise.all([
      getActiveGroupMemberUserIds(payload.groupId),
      getActiveAdvisorName(payload.groupId),
    ]);
    if (memberIds.length === 0) return;

    await notificationService.notifyUsers({
      recipientIds: memberIds,
      type: NotificationType.TASK_PLAN_CHANGED,
      title: "Advisor task feedback",
      message: `Your advisor posted feedback on task: ${payload.taskTitle}.`,
      metadata: {
        category: "TASK",
        entityId: payload.taskId,
        href: "/dashboard/tasks",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("defense:scheduled", async (payload) => {
    const [memberIds, groupName, examinerName] = await Promise.all([
      getActiveGroupMemberUserIds(payload.groupId),
      getGroupDisplayName(payload.groupId),
      payload.examinerId ? getUserFullName(payload.examinerId) : Promise.resolve(undefined),
    ]);
    const scheduleText = payload.defenseDate
      ? ` on ${payload.defenseDate}`
      : "";

    if (memberIds.length > 0) {
      await notificationService.notifyUsers({
        recipientIds: memberIds,
        type: NotificationType.ANNOUNCEMENT,
        title: "Final defense scheduled",
        message: `Final defense for ${groupName} has been scheduled${scheduleText}.`,
        metadata: {
          category: "DEFENSE",
          entityId: payload.defenseId,
          href: "/dashboard/student",
          ...actorMeta(examinerName),
        },
      });
    }

    if (payload.examinerId) {
      const leaderName = await getGroupLeaderName(payload.groupId);
      await notificationService.createNotification({
        recipientId: payload.examinerId,
        type: NotificationType.ANNOUNCEMENT,
        title: "Assigned to final defense",
        message: `You are assigned to examine ${groupName}${scheduleText}.`,
        metadata: {
          category: "DEFENSE",
          entityId: payload.defenseId,
          href: "/dashboard/examiner/defense",
          ...actorMeta(leaderName),
        },
      });
    }
  });

  onDomainEvent("defense:completed", async (payload) => {
    const [memberIds, groupName, defense] = await Promise.all([
      getActiveGroupMemberUserIds(payload.groupId),
      getGroupDisplayName(payload.groupId),
      prisma.defenseRecord.findUnique({
        where: { id: payload.defenseId },
        select: { examiner: { select: { firstName: true, lastName: true } } },
      }),
    ]);
    if (memberIds.length === 0) return;

    const actorName = defense?.examiner
      ? `${defense.examiner.firstName} ${defense.examiner.lastName}`.trim()
      : undefined;

    await notificationService.notifyUsers({
      recipientIds: memberIds,
      type: NotificationType.ANNOUNCEMENT,
      title: "Final defense completed",
      message: `The final defense record for ${groupName} has been completed.`,
      metadata: {
        category: "DEFENSE",
        entityId: payload.defenseId,
        href: "/dashboard/student/results",
        ...actorMeta(actorName),
      },
    });
  });

  onDomainEvent("results:published", async (payload) => {
    const recipientIds = dedupe(payload.studentUserIds);
    if (recipientIds.length === 0) return;

    const deptHeadIds = await getActiveUserIdsByRole(UserRole.DEPARTMENT_HEAD);
    const publisherName = deptHeadIds[0]
      ? await getUserFullName(deptHeadIds[0])
      : undefined;

    await notificationService.notifyUsers({
      recipientIds,
      type: NotificationType.FINAL_GRADE_RELEASED,
      title: "Final results published",
      message: "Your final project grade has been published.",
      metadata: {
        category: "RESULT",
        entityId: payload.groupId,
        href: "/dashboard/student/results",
        ...actorMeta(publisherName),
      },
    });
  });
}
