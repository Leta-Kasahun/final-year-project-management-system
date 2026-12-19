import { UserRole, type ProposalStatus } from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  hasPdfSignature,
  safeDeleteAbsoluteFile,
  toRelativeUploadPath,
} from "../../../shared/index.js";
import { proposalQueryRepository } from "../repository/index.js";
import type { ProposalRequestContext } from "../types/index.js";

export async function validateUploadedPdfOrCleanup(
  file: Express.Multer.File | undefined,
): Promise<{
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileMimeType: string;
}> {
  if (!file || !file.path) {
    throw new BadRequestError("Proposal PDF document is required");
  }

  const isValidPdf = await hasPdfSignature(file.path);
  if (!isValidPdf) {
    await safeDeleteAbsoluteFile(file.path);
    throw new BadRequestError("Uploaded file is not a valid PDF document");
  }

  return {
    fileUrl: toRelativeUploadPath(file.path),
    fileName: file.originalname,
    fileSize: file.size,
    fileMimeType: file.mimetype || "application/pdf",
  };
}

export async function assertProposalReadAccess(
  proposal: {
    groupId: string | null;
    studentId: string;
    status: ProposalStatus;
    deletedAt: Date | null;
  },
  ctx: ProposalRequestContext,
): Promise<void> {
  if (proposal.deletedAt !== null) {
    throw new NotFoundError("Proposal not found");
  }

  if (
    proposal.status === "DRAFT" &&
    ctx.actorRole !== UserRole.STUDENT &&
    ctx.actorRole !== UserRole.SUPER_ADMIN
  ) {
    throw new ForbiddenError(
      "Draft proposals are only visible to the submitting student group",
    );
  }

  if (
    ctx.actorRole === UserRole.PROPOSAL_COMMITTEE ||
    ctx.actorRole === UserRole.DEPARTMENT_HEAD ||
    ctx.actorRole === UserRole.SUPER_ADMIN
  ) {
    return;
  }

  if (ctx.actorRole === UserRole.STUDENT) {
    if (proposal.studentId === ctx.actorId) return;
    if (proposal.groupId) {
      const studentGroup = await proposalQueryRepository.findActiveStudentGroup(
        ctx.actorId,
      );
      if (studentGroup?.group.id === proposal.groupId) return;
    }
    throw new ForbiddenError("You can only view your own group's proposal");
  }

  if (ctx.actorRole === UserRole.ADVISOR) {
    const assigned = await proposalQueryRepository.isAdvisorAssignedToGroup(
      ctx.actorId,
      proposal.groupId,
      proposal.studentId,
    );
    if (!assigned) {
      throw new ForbiddenError("You are not assigned to this project group");
    }
    return;
  }

  throw new ForbiddenError("You do not have access to this proposal");
}

export async function assertProposalLeaderMutation(
  proposal: { groupId: string | null; studentId: string; deletedAt: Date | null },
  ctx: ProposalRequestContext,
): Promise<void> {
  if (proposal.deletedAt !== null) {
    throw new NotFoundError("Proposal not found");
  }

  if (ctx.actorRole === UserRole.SUPER_ADMIN) {
    return;
  }

  const active = await proposalQueryRepository.findActiveStudentGroup(ctx.actorId);
  const isAuthorizedLeader =
    (active?.isLeader && active.group.id === proposal.groupId) ||
    (proposal.groupId === null && proposal.studentId === ctx.actorId);

  if (!isAuthorizedLeader) {
    throw new ForbiddenError(
      "Only the designated group leader can modify or delete this proposal",
    );
  }
}

export function isInitialUnreviewedProposal(proposal: {
  status: ProposalStatus;
  _count: { reviews: number; versions: number };
}): boolean {
  return (
    proposal.status === "DRAFT" ||
    (proposal.status === "PENDING_REVIEW" &&
      proposal._count.reviews === 0 &&
      proposal._count.versions <= 1)
  );
}

export async function requireLeaderGroupWithApprovedTitle(userId: string) {
  const active = await proposalQueryRepository.findActiveStudentGroup(userId);
  if (!active) {
    throw new NotFoundError(
      "You must belong to an active project group before submitting a proposal",
    );
  }

  if (!active.isLeader) {
    throw new ForbiddenError(
      "Only the designated group leader can submit or revise the group proposal",
    );
  }

  const approvedRound = await proposalQueryRepository.findApprovedTitleForGroup(
    active.group.id,
  );
  const selectedTitle = approvedRound?.decision?.selectedTitle;

  if (!approvedRound || !selectedTitle) {
    throw new BadRequestError(
      "Your group must have an approved project title before submitting a proposal",
    );
  }

  return {
    group: active.group,
    approvedTitle: selectedTitle,
    memberUserIds: active.group.members.map((m) => m.student.userId),
  };
}
