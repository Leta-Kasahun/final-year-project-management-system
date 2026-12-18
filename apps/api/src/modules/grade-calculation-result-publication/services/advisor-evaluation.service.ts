import { UserRole } from '../../../generated/prisma/client.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../../shared/exceptions/index.js';
import type {
  IAdvisorEvaluationRepository,
  PaginatedResult,
} from '../repository/advisor-evaluation.repository.interface.js';
import type {
  AdvisorEvaluationDetailDto,
  AdvisorEvaluationHistoryEntryDto,
  AdvisorEvaluationSnapshot,
  AdvisorEvaluationSummaryDto,
  ApproveAdvisorEvaluationInput,
  ListAdvisorEvaluationsQuery,
  ReturnAdvisorEvaluationInput,
  SaveAdvisorEvaluationDraftInput,
  SubmitAdvisorEvaluationInput,
} from '../types/advisor-evaluation.types.js';
import { ADVISOR_EVALUATION_RUBRIC_VERSION } from '../types/advisor-evaluation.types.js';

export interface AdvisorEvaluationActor {
  id: string;
  role: UserRole;
}

export class AdvisorEvaluationService {
  constructor(private readonly repository: IAdvisorEvaluationRepository) {}

  async listEvaluations(
    actor: AdvisorEvaluationActor,
    query: ListAdvisorEvaluationsQuery,
  ): Promise<PaginatedResult<AdvisorEvaluationSummaryDto>> {
    if (actor.role === UserRole.ADVISOR) {
      const advisor = await this.repository.findAdvisorProfileByUserId(actor.id);
      if (!advisor) {
        throw new ForbiddenError('Advisor profile not found for authenticated user');
      }
      return this.repository.listAssignedGroupsForAdvisor(advisor.id, query);
    }

    if (actor.role === UserRole.DEPARTMENT_HEAD) {
      const head = await this.repository.findDepartmentHeadByUserId(actor.id);
      if (!head) {
        throw new ForbiddenError('Department Head profile not found for authenticated user');
      }
      return this.repository.listEvaluationsForDepartment(head.departmentId, query);
    }

    throw new ForbiddenError('You are not authorized to list advisor evaluations');
  }

  async getEvaluationByGroup(
    actor: AdvisorEvaluationActor,
    groupId: string,
  ): Promise<AdvisorEvaluationDetailDto> {
    const group = await this.repository.findGroupContext(groupId);
    if (!group) {
      throw new NotFoundError('Project group not found');
    }

    if (actor.role === UserRole.ADVISOR) {
      const advisor = await this.repository.findAdvisorProfileByUserId(actor.id);
      if (!advisor) {
        throw new ForbiddenError('Advisor profile not found');
      }
      const assignment = await this.repository.findActiveAdvisorAssignment(advisor.id, groupId);
      if (!assignment) {
        throw new ForbiddenError('You are not currently assigned to this project group');
      }

      const existing = await this.repository.findEvaluationDetailByGroupAndCycle(
        groupId,
        group.academicCycleId,
      );
      if (existing) {
        if (existing.advisorId !== advisor.id) {
          throw new ForbiddenError(
            'This evaluation belongs to a previous advisor; automatic takeover is not permitted',
          );
        }
        return {
          ...existing,
          canApprove: false,
          canReturn: false,
        };
      }

      const activeRoster = await this.repository.findActiveGroupMembers(groupId);
      return {
        id: null,
        groupId: group.id,
        groupName: group.name,
        academicCycleId: group.academicCycleId,
        academicCycleName: group.academicCycleName,
        advisorId: advisor.id,
        advisorName: advisor.fullName,
        advisorAssignmentId: assignment.id,
        status: 'NOT_STARTED',
        version: 0,
        rubricVersion: ADVISOR_EVALUATION_RUBRIC_VERSION,
        cp6Mark: null,
        rosterCount: activeRoster.length,
        submittedAt: null,
        submittedById: null,
        returnedAt: null,
        returnedById: null,
        returnReason: null,
        approvedAt: null,
        approvedById: null,
        submittedVersion: null,
        approvedVersion: null,
        updatedAt: null,
        students: activeRoster.map((m) => ({
          studentId: m.studentId,
          studentName: m.studentName,
          universityStudentId: m.universityStudentId,
          cp1Mark: null,
          cp2Mark: null,
          cp3Mark: null,
          cp4Mark: null,
          cp5Mark: null,
          advisorEvaluationMark: null,
        })),
        currentRoster: activeRoster.map((m) => ({
          ...m,
          isInEvaluationSnapshot: false,
        })),
        canEdit: true,
        canSubmit: true,
        canApprove: false,
        canReturn: false,
      };
    }

    if (actor.role === UserRole.DEPARTMENT_HEAD) {
      const head = await this.repository.findDepartmentHeadByUserId(actor.id);
      if (!head || head.departmentId !== group.departmentId) {
        throw new ForbiddenError('Group is outside your department scope');
      }
      const existing = await this.repository.findEvaluationDetailByGroupAndCycle(
        groupId,
        group.academicCycleId,
      );
      if (!existing) {
        throw new NotFoundError('Advisor evaluation has not been started for this group');
      }
      return {
        ...existing,
        canEdit: false,
        canSubmit: false,
      };
    }

    throw new ForbiddenError('You are not authorized to view advisor evaluations');
  }

  async saveDraft(
    actor: AdvisorEvaluationActor,
    groupId: string,
    input: SaveAdvisorEvaluationDraftInput,
  ): Promise<AdvisorEvaluationDetailDto> {
    if (actor.role !== UserRole.ADVISOR) {
      throw new ForbiddenError('Only an assigned Advisor can create or edit a draft evaluation');
    }

    const group = await this.repository.findGroupContext(groupId);
    if (!group) {
      throw new NotFoundError('Project group not found');
    }

    const advisor = await this.repository.findAdvisorProfileByUserId(actor.id);
    if (!advisor) {
      throw new ForbiddenError('Advisor profile not found');
    }

    const assignment = await this.repository.findActiveAdvisorAssignment(advisor.id, groupId);
    if (!assignment) {
      throw new ForbiddenError('You are not currently assigned to this project group');
    }

    const activeRoster = await this.repository.findActiveGroupMembers(groupId);
    const activeStudentIds = new Set(activeRoster.map((m) => m.studentId));
    for (const row of input.students) {
      if (!activeStudentIds.has(row.studentId)) {
        throw new ValidationError(
          `Student ${row.studentId} is not an active member of this project group`,
        );
      }
    }

    const existing = await this.repository.findEvaluationDetailByGroupAndCycle(
      groupId,
      group.academicCycleId,
    );
    if (existing && existing.advisorId !== advisor.id) {
      throw new ForbiddenError(
        'This evaluation belongs to a previous advisor; automatic takeover is not permitted',
      );
    }

    const previousSnapshot: AdvisorEvaluationSnapshot | null = existing
      ? {
          status: existing.status as AdvisorEvaluationSnapshot['status'],
          version: existing.version,
          groupId: existing.groupId,
          academicCycleId: existing.academicCycleId,
          advisorId: existing.advisorId,
          rubricVersion: existing.rubricVersion,
          cp6Mark: existing.cp6Mark,
          returnReason: existing.returnReason,
          rosterSnapshot: null,
          students: existing.students.map((s) => ({
            studentId: s.studentId,
            cp1Mark: s.cp1Mark,
            cp2Mark: s.cp2Mark,
            cp3Mark: s.cp3Mark,
            cp4Mark: s.cp4Mark,
            cp5Mark: s.cp5Mark,
          })),
        }
      : null;

    const saved = await this.repository.upsertDraftEvaluation({
      groupId,
      academicCycleId: group.academicCycleId,
      advisorId: advisor.id,
      advisorAssignmentId: assignment.id,
      actorUserId: actor.id,
      input,
      previousSnapshot,
    });

    return {
      ...saved,
      canApprove: false,
      canReturn: false,
    };
  }

  async submitEvaluation(
    actor: AdvisorEvaluationActor,
    groupId: string,
    input: SubmitAdvisorEvaluationInput,
  ): Promise<AdvisorEvaluationDetailDto> {
    if (actor.role !== UserRole.ADVISOR) {
      throw new ForbiddenError('Only an assigned Advisor can submit an evaluation');
    }

    const group = await this.repository.findGroupContext(groupId);
    if (!group) {
      throw new NotFoundError('Project group not found');
    }

    const advisor = await this.repository.findAdvisorProfileByUserId(actor.id);
    if (!advisor) {
      throw new ForbiddenError('Advisor profile not found');
    }

    const assignment = await this.repository.findActiveAdvisorAssignment(advisor.id, groupId);
    if (!assignment) {
      throw new ForbiddenError('You are not currently assigned to this project group');
    }

    const existing = await this.repository.findEvaluationDetailByGroupAndCycle(
      groupId,
      group.academicCycleId,
    );
    if (!existing || !existing.id) {
      throw new NotFoundError('Advisor evaluation draft not found');
    }
    if (existing.advisorId !== advisor.id) {
      throw new ForbiddenError(
        'This evaluation belongs to a previous advisor; automatic takeover is not permitted',
      );
    }
    if (existing.status !== 'DRAFT' && existing.status !== 'RETURNED') {
      throw new ConflictError(`Cannot submit evaluation in ${existing.status} status`);
    }
    if (existing.cp6Mark === null) {
      throw new ValidationError('Shared CP6 score is required before submission');
    }

    const activeRoster = await this.repository.findActiveGroupMembers(groupId);
    if (activeRoster.length === 0) {
      throw new ValidationError('Cannot submit evaluation for a group with no active members');
    }

    const studentMap = new Map(existing.students.map((s) => [s.studentId, s]));
    for (const member of activeRoster) {
      const row = studentMap.get(member.studentId);
      if (
        !row ||
        row.cp1Mark === null ||
        row.cp2Mark === null ||
        row.cp3Mark === null ||
        row.cp4Mark === null ||
        row.cp5Mark === null
      ) {
        throw new ValidationError(
          `Incomplete CP1-CP5 scores for active student ${member.studentName}`,
        );
      }
    }

    const submitted = await this.repository.submitEvaluation({
      evaluationId: existing.id,
      expectedVersion: input.expectedVersion,
      actorUserId: actor.id,
      rosterSnapshot: activeRoster,
      isResubmission: existing.status === 'RETURNED',
    });

    return {
      ...submitted,
      canApprove: false,
      canReturn: false,
    };
  }

  async approveEvaluation(
    actor: AdvisorEvaluationActor,
    groupId: string,
    input: ApproveAdvisorEvaluationInput,
  ): Promise<AdvisorEvaluationDetailDto> {
    if (actor.role !== UserRole.DEPARTMENT_HEAD) {
      throw new ForbiddenError('Only a Department Head can approve an advisor evaluation');
    }

    const group = await this.repository.findGroupContext(groupId);
    if (!group) {
      throw new NotFoundError('Project group not found');
    }

    const head = await this.repository.findDepartmentHeadByUserId(actor.id);
    if (!head || head.departmentId !== group.departmentId) {
      throw new ForbiddenError('Group is outside your department scope');
    }

    const existing = await this.repository.findEvaluationDetailByGroupAndCycle(
      groupId,
      group.academicCycleId,
    );
    if (!existing || !existing.id) {
      throw new NotFoundError('Advisor evaluation not found');
    }

    const approved = await this.repository.approveEvaluation({
      evaluationId: existing.id,
      expectedVersion: input.expectedVersion,
      actorUserId: actor.id,
    });

    return {
      ...approved,
      canEdit: false,
      canSubmit: false,
    };
  }

  async returnEvaluation(
    actor: AdvisorEvaluationActor,
    groupId: string,
    input: ReturnAdvisorEvaluationInput,
  ): Promise<AdvisorEvaluationDetailDto> {
    if (actor.role !== UserRole.DEPARTMENT_HEAD) {
      throw new ForbiddenError('Only a Department Head can return an advisor evaluation');
    }

    const group = await this.repository.findGroupContext(groupId);
    if (!group) {
      throw new NotFoundError('Project group not found');
    }

    const head = await this.repository.findDepartmentHeadByUserId(actor.id);
    if (!head || head.departmentId !== group.departmentId) {
      throw new ForbiddenError('Group is outside your department scope');
    }

    const existing = await this.repository.findEvaluationDetailByGroupAndCycle(
      groupId,
      group.academicCycleId,
    );
    if (!existing || !existing.id) {
      throw new NotFoundError('Advisor evaluation not found');
    }

    const returned = await this.repository.returnEvaluation({
      evaluationId: existing.id,
      expectedVersion: input.expectedVersion,
      actorUserId: actor.id,
      reason: input.reason,
    });

    return {
      ...returned,
      canEdit: false,
      canSubmit: false,
    };
  }

  async listHistory(
    actor: AdvisorEvaluationActor,
    groupId: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<AdvisorEvaluationHistoryEntryDto>> {
    const group = await this.repository.findGroupContext(groupId);
    if (!group) {
      throw new NotFoundError('Project group not found');
    }

    if (actor.role === UserRole.ADVISOR) {
      const advisor = await this.repository.findAdvisorProfileByUserId(actor.id);
      if (!advisor) {
        throw new ForbiddenError('Advisor profile not found');
      }
      const assignment = await this.repository.findActiveAdvisorAssignment(advisor.id, groupId);
      if (!assignment) {
        throw new ForbiddenError('You are not currently assigned to this project group');
      }
    } else if (actor.role === UserRole.DEPARTMENT_HEAD) {
      const head = await this.repository.findDepartmentHeadByUserId(actor.id);
      if (!head || head.departmentId !== group.departmentId) {
        throw new ForbiddenError('Group is outside your department scope');
      }
    } else {
      throw new ForbiddenError('You are not authorized to view evaluation history');
    }

    const existing = await this.repository.findEvaluationDetailByGroupAndCycle(
      groupId,
      group.academicCycleId,
    );
    if (!existing || !existing.id) {
      return { items: [], total: 0, page, limit };
    }

    return this.repository.listEvaluationHistory(existing.id, page, limit);
  }
}
