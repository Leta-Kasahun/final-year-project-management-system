import {
  AdvisorEvaluationHistoryAction,
  AdvisorEvaluationStatus,
  Prisma,
} from '../../../generated/prisma/client.js';
import { prisma } from '../../../lib/index.js';
import { ConflictError, NotFoundError } from '../../../shared/exceptions/index.js';
import { calculateAdvisorIndividualMark } from '../services/advisor-evaluation-scoring.util.js';
import {
  ADVISOR_EVALUATION_RUBRIC_VERSION,
  type AdvisorEvaluationDetailDto,
  type AdvisorEvaluationHistoryEntryDto,
  type AdvisorEvaluationRosterMember,
  type AdvisorEvaluationSnapshot,
  type AdvisorEvaluationSummaryDto,
  type ListAdvisorEvaluationsQuery,
  type SaveAdvisorEvaluationDraftInput,
} from '../types/advisor-evaluation.types.js';
import type {
  ActiveAdvisorAssignmentRecord,
  AdvisorProfileRecord,
  DepartmentHeadProfileRecord,
  GroupContextRecord,
  IAdvisorEvaluationRepository,
  PaginatedResult,
} from './advisor-evaluation.repository.interface.js';

function toNum(val: Prisma.Decimal | null | undefined): number | null {
  if (val === null || val === undefined) {
    return null;
  }
  return Number(val);
}

function formatUserName(user: { firstName: string; lastName: string }): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export function normalizePagination(pageInput?: number, limitInput?: number) {
  const page = Math.max(1, Number.isFinite(Number(pageInput)) && Number(pageInput) >= 1 ? Math.floor(Number(pageInput)) : 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.isFinite(Number(limitInput)) && Number(limitInput) >= 1 ? Math.floor(Number(limitInput)) : 20),
  );
  return { page, limit, skip: (page - 1) * limit };
}

export class PrismaAdvisorEvaluationRepository implements IAdvisorEvaluationRepository {
  async findAdvisorProfileByUserId(userId: string): Promise<AdvisorProfileRecord | null> {
    const advisor = await prisma.advisor.findUnique({
      where: { userId },
      include: { user: { select: { firstName: true, lastName: true } } },
    });
    if (!advisor) return null;
    return {
      id: advisor.id,
      userId: advisor.userId,
      departmentId: 'default',
      fullName: formatUserName(advisor.user),
    };
  }

  async findDepartmentHeadByUserId(userId: string): Promise<DepartmentHeadProfileRecord | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!user || user.role !== 'DEPARTMENT_HEAD') return null;
    return {
      id: user.id,
      userId: user.id,
      departmentId: 'default',
    };
  }

  async findActiveAdvisorAssignment(
    advisorId: string,
    groupId: string,
  ): Promise<ActiveAdvisorAssignmentRecord | null> {
    const assignment = await prisma.advisorAssignment.findFirst({
      where: {
        advisorId,
        groupId,
        endedAt: null,
      },
      select: { id: true, advisorId: true, groupId: true, assignedAt: true },
    });
    if (!assignment) return null;
    return {
      id: assignment.id,
      advisorId: assignment.advisorId,
      groupId: assignment.groupId,
      startedAt: assignment.assignedAt,
    };
  }

  async findGroupContext(groupId: string): Promise<GroupContextRecord | null> {
    const group = await prisma.projectGroup.findUnique({
      where: { id: groupId },
      include: {
        academicCycle: { select: { id: true, name: true } },
      },
    });
    if (!group) return null;
    return {
      id: group.id,
      name: group.name,
      academicCycleId: group.academicCycleId,
      academicCycleName: group.academicCycle.name,
      departmentId: 'default',
    };
  }

  async findActiveGroupMembers(groupId: string): Promise<AdvisorEvaluationRosterMember[]> {
    const members = await prisma.groupMember.findMany({
      where: { groupId, leftAt: null },
      include: {
        student: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, studentId: true } },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
    return members.map((m) => ({
      studentId: m.studentId,
      studentUserId: m.student.userId,
      studentName: formatUserName(m.student.user),
      universityStudentId: m.student.user.studentId,
    }));
  }

  async listAssignedGroupsForAdvisor(
    advisorId: string,
    query: ListAdvisorEvaluationsQuery,
  ): Promise<PaginatedResult<AdvisorEvaluationSummaryDto>> {
    const where: Prisma.AdvisorAssignmentWhereInput = {
      advisorId,
      endedAt: null,
      ...(query.groupId ? { groupId: query.groupId } : {}),
      ...(query.academicCycleId
        ? { group: { academicCycleId: query.academicCycleId } }
        : {}),
    };

    const { page, limit, skip } = normalizePagination(query.page, query.limit);

    const [total, assignments] = await Promise.all([
      prisma.advisorAssignment.count({ where }),
      prisma.advisorAssignment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { assignedAt: 'desc' },
        include: {
          advisor: { include: { user: { select: { firstName: true, lastName: true } } } },
          group: {
            include: {
              academicCycle: { select: { id: true, name: true } },
              members: { where: { leftAt: null }, select: { id: true } },
              advisorFinalEvaluations: {
                take: 1,
                include: { students: { select: { id: true } } },
              },
            },
          },
        },
      }),
    ]);

    const items: AdvisorEvaluationSummaryDto[] = assignments
      .map((a) => {
        const evalRow = a.group.advisorFinalEvaluations[0] ?? null;
        if (query.status && evalRow?.status !== query.status) {
          return null;
        }
        return {
          id: evalRow?.id ?? null,
          groupId: a.groupId,
          groupName: a.group.name,
          academicCycleId: a.group.academicCycleId,
          academicCycleName: a.group.academicCycle.name,
          advisorId: a.advisorId,
          advisorName: formatUserName(a.advisor.user),
          status: evalRow ? (evalRow.status as AdvisorEvaluationSummaryDto['status']) : 'NOT_STARTED',
          version: evalRow?.version ?? 0,
          rosterCount: evalRow ? evalRow.students.length : a.group.members.length,
          submittedAt: evalRow?.submittedAt?.toISOString() ?? null,
          submittedById: evalRow?.submittedById ?? null,
          returnedAt: evalRow?.returnedAt?.toISOString() ?? null,
          returnedById: evalRow?.returnedById ?? null,
          returnReason: evalRow?.returnReason ?? null,
          approvedAt: evalRow?.approvedAt?.toISOString() ?? null,
          approvedById: evalRow?.approvedById ?? null,
          submittedVersion: evalRow?.submittedVersion ?? null,
          approvedVersion: evalRow?.approvedVersion ?? null,
          updatedAt: evalRow?.updatedAt.toISOString() ?? null,
        };
      })
      .filter((x): x is AdvisorEvaluationSummaryDto => x !== null);

    return { items, total, page, limit };
  }

  async listEvaluationsForDepartment(
    _departmentId: string,
    query: ListAdvisorEvaluationsQuery,
  ): Promise<PaginatedResult<AdvisorEvaluationSummaryDto>> {
    const where: Prisma.AdvisorFinalEvaluationWhereInput = {
      ...(query.academicCycleId ? { academicCycleId: query.academicCycleId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.groupId ? { groupId: query.groupId } : {}),
      ...(query.advisorId ? { advisorId: query.advisorId } : {}),
    };

    const { page, limit, skip } = normalizePagination(query.page, query.limit);

    const [total, rows] = await Promise.all([
      prisma.advisorFinalEvaluation.count({ where }),
      prisma.advisorFinalEvaluation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          group: { select: { name: true } },
          academicCycle: { select: { name: true } },
          advisor: { include: { user: { select: { firstName: true, lastName: true } } } },
          students: { select: { id: true } },
        },
      }),
    ]);

    const items: AdvisorEvaluationSummaryDto[] = rows.map((row) => ({
      id: row.id,
      groupId: row.groupId,
      groupName: row.group.name,
      academicCycleId: row.academicCycleId,
      academicCycleName: row.academicCycle.name,
      advisorId: row.advisorId,
      advisorName: formatUserName(row.advisor.user),
      status: row.status,
      version: row.version,
      rosterCount: row.students.length,
      submittedAt: row.submittedAt?.toISOString() ?? null,
      submittedById: row.submittedById,
      returnedAt: row.returnedAt?.toISOString() ?? null,
      returnedById: row.returnedById,
      returnReason: row.returnReason,
      approvedAt: row.approvedAt?.toISOString() ?? null,
      approvedById: row.approvedById,
      submittedVersion: row.submittedVersion,
      approvedVersion: row.approvedVersion,
      updatedAt: row.updatedAt.toISOString(),
    }));

    return { items, total, page, limit };
  }

  async findEvaluationDetailByGroupAndCycle(
    groupId: string,
    academicCycleId: string,
  ): Promise<AdvisorEvaluationDetailDto | null> {
    const row = await prisma.advisorFinalEvaluation.findUnique({
      where: { groupId_academicCycleId: { groupId, academicCycleId } },
      include: {
        group: { select: { name: true } },
        academicCycle: { select: { name: true } },
        advisor: { include: { user: { select: { firstName: true, lastName: true } } } },
        students: {
          include: {
            student: {
              include: {
                user: { select: { firstName: true, lastName: true, studentId: true } },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!row) return null;

    const cp6 = toNum(row.cp6Mark);
    const activeMembers = await this.findActiveGroupMembers(groupId);
    const snapshotIds = new Set(row.students.map((s) => s.studentId));

    return {
      id: row.id,
      groupId: row.groupId,
      groupName: row.group.name,
      academicCycleId: row.academicCycleId,
      academicCycleName: row.academicCycle.name,
      advisorId: row.advisorId,
      advisorName: formatUserName(row.advisor.user),
      advisorAssignmentId: row.advisorAssignmentId,
      status: row.status,
      version: row.version,
      rubricVersion: row.rubricVersion,
      cp6Mark: cp6,
      rosterCount: row.students.length,
      submittedAt: row.submittedAt?.toISOString() ?? null,
      submittedById: row.submittedById,
      returnedAt: row.returnedAt?.toISOString() ?? null,
      returnedById: row.returnedById,
      returnReason: row.returnReason,
      approvedAt: row.approvedAt?.toISOString() ?? null,
      approvedById: row.approvedById,
      submittedVersion: row.submittedVersion,
      approvedVersion: row.approvedVersion,
      updatedAt: row.updatedAt.toISOString(),
      students: row.students.map((s) => {
        const cp1 = toNum(s.cp1Mark);
        const cp2 = toNum(s.cp2Mark);
        const cp3 = toNum(s.cp3Mark);
        const cp4 = toNum(s.cp4Mark);
        const cp5 = toNum(s.cp5Mark);
        const allPresent =
          cp1 !== null &&
          cp2 !== null &&
          cp3 !== null &&
          cp4 !== null &&
          cp5 !== null &&
          cp6 !== null;
        return {
          studentId: s.studentId,
          studentName: formatUserName(s.student.user),
          universityStudentId: s.student.user.studentId,
          cp1Mark: cp1,
          cp2Mark: cp2,
          cp3Mark: cp3,
          cp4Mark: cp4,
          cp5Mark: cp5,
          advisorEvaluationMark: allPresent
            ? calculateAdvisorIndividualMark({
                cp1Mark: cp1,
                cp2Mark: cp2,
                cp3Mark: cp3,
                cp4Mark: cp4,
                cp5Mark: cp5,
                cp6Mark: cp6,
              })
            : null,
        };
      }),
      currentRoster: activeMembers.map((m) => ({
        ...m,
        isInEvaluationSnapshot: snapshotIds.has(m.studentId),
      })),
      canEdit: row.status === 'DRAFT' || row.status === 'RETURNED',
      canSubmit: row.status === 'DRAFT' || row.status === 'RETURNED',
      canApprove: row.status === 'SUBMITTED',
      canReturn: row.status === 'SUBMITTED',
    };
  }

  async upsertDraftEvaluation(params: {
    groupId: string;
    academicCycleId: string;
    advisorId: string;
    advisorAssignmentId: string;
    actorUserId: string;
    input: SaveAdvisorEvaluationDraftInput;
    previousSnapshot: AdvisorEvaluationSnapshot | null;
  }): Promise<AdvisorEvaluationDetailDto> {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.advisorFinalEvaluation.findUnique({
        where: {
          groupId_academicCycleId: {
            groupId: params.groupId,
            academicCycleId: params.academicCycleId,
          },
        },
      });

      let evaluationId: string;
      let nextVersion: number;
      let action: AdvisorEvaluationHistoryAction;

      if (!existing) {
        if (params.input.expectedVersion !== 0) {
          throw new ConflictError('Evaluation does not exist yet; expectedVersion must be 0');
        }
        const created = await tx.advisorFinalEvaluation.create({
          data: {
            groupId: params.groupId,
            academicCycleId: params.academicCycleId,
            advisorId: params.advisorId,
            advisorAssignmentId: params.advisorAssignmentId,
            status: AdvisorEvaluationStatus.DRAFT,
            version: 1,
            rubricVersion: ADVISOR_EVALUATION_RUBRIC_VERSION,
            cp6Mark: params.input.cp6Mark,
            createdById: params.actorUserId,
            updatedById: params.actorUserId,
          },
        });
        evaluationId = created.id;
        nextVersion = 1;
        action = AdvisorEvaluationHistoryAction.CREATED;
      } else {
        if (existing.version !== params.input.expectedVersion) {
          throw new ConflictError('Evaluation has been modified by another request');
        }
        if (existing.status !== AdvisorEvaluationStatus.DRAFT && existing.status !== AdvisorEvaluationStatus.RETURNED) {
          throw new ConflictError(`Cannot edit evaluation in ${existing.status} status`);
        }
        const updated = await tx.advisorFinalEvaluation.updateMany({
          where: { id: existing.id, version: params.input.expectedVersion },
          data: {
            cp6Mark: params.input.cp6Mark,
            updatedById: params.actorUserId,
            version: { increment: 1 },
          },
        });
        if (updated.count !== 1) {
          throw new ConflictError('Concurrent modification detected');
        }
        evaluationId = existing.id;
        nextVersion = existing.version + 1;
        action = AdvisorEvaluationHistoryAction.DRAFT_UPDATED;
      }

      await tx.advisorFinalEvaluationStudent.deleteMany({
        where: { evaluationId },
      });

      if (params.input.students.length > 0) {
        await tx.advisorFinalEvaluationStudent.createMany({
          data: params.input.students.map((s) => ({
            evaluationId,
            studentId: s.studentId,
            cp1Mark: s.cp1Mark,
            cp2Mark: s.cp2Mark,
            cp3Mark: s.cp3Mark,
            cp4Mark: s.cp4Mark,
            cp5Mark: s.cp5Mark,
          })),
        });
      }

      const newState: AdvisorEvaluationSnapshot = {
        status: existing?.status === 'RETURNED' ? 'RETURNED' : 'DRAFT',
        version: nextVersion,
        groupId: params.groupId,
        academicCycleId: params.academicCycleId,
        advisorId: params.advisorId,
        rubricVersion: ADVISOR_EVALUATION_RUBRIC_VERSION,
        cp6Mark: params.input.cp6Mark,
        returnReason: existing?.returnReason ?? null,
        rosterSnapshot: null,
        students: params.input.students,
      };

      await tx.advisorFinalEvaluationHistory.create({
        data: {
          evaluationId,
          action,
          version: nextVersion,
          actorId: params.actorUserId,
          previousState: params.previousSnapshot as unknown as Prisma.InputJsonValue,
          newState: newState as unknown as Prisma.InputJsonValue,
        },
      });
    });

    const detail = await this.findEvaluationDetailByGroupAndCycle(
      params.groupId,
      params.academicCycleId,
    );
    if (!detail) {
      throw new NotFoundError('Evaluation not found after save');
    }
    return detail;
  }

  async submitEvaluation(params: {
    evaluationId: string;
    expectedVersion: number;
    actorUserId: string;
    rosterSnapshot: AdvisorEvaluationRosterMember[];
    isResubmission: boolean;
  }): Promise<AdvisorEvaluationDetailDto> {
    const updatedRow = await prisma.$transaction(async (tx) => {
      const existing = await tx.advisorFinalEvaluation.findUnique({
        where: { id: params.evaluationId },
        include: { students: true },
      });
      if (!existing) {
        throw new NotFoundError('Advisor evaluation not found');
      }
      if (existing.version !== params.expectedVersion) {
        throw new ConflictError('Evaluation has been modified by another request');
      }
      if (existing.status !== 'DRAFT' && existing.status !== 'RETURNED') {
        throw new ConflictError(`Cannot submit evaluation in ${existing.status} status`);
      }

      const nextVersion = existing.version + 1;
      const updateResult = await tx.advisorFinalEvaluation.updateMany({
        where: { id: existing.id, version: params.expectedVersion },
        data: {
          status: AdvisorEvaluationStatus.SUBMITTED,
          version: nextVersion,
          submittedVersion: nextVersion,
          submittedById: params.actorUserId,
          submittedAt: new Date(),
          updatedById: params.actorUserId,
          rosterSnapshot: params.rosterSnapshot as unknown as Prisma.InputJsonValue,
        },
      });
      if (updateResult.count !== 1) {
        throw new ConflictError('Concurrent modification detected during submission');
      }

      const newState: AdvisorEvaluationSnapshot = {
        status: 'SUBMITTED',
        version: nextVersion,
        groupId: existing.groupId,
        academicCycleId: existing.academicCycleId,
        advisorId: existing.advisorId,
        rubricVersion: existing.rubricVersion,
        cp6Mark: toNum(existing.cp6Mark),
        returnReason: existing.returnReason,
        rosterSnapshot: params.rosterSnapshot,
        students: existing.students.map((s) => ({
          studentId: s.studentId,
          cp1Mark: toNum(s.cp1Mark),
          cp2Mark: toNum(s.cp2Mark),
          cp3Mark: toNum(s.cp3Mark),
          cp4Mark: toNum(s.cp4Mark),
          cp5Mark: toNum(s.cp5Mark),
        })),
      };

      await tx.advisorFinalEvaluationHistory.create({
        data: {
          evaluationId: existing.id,
          action: params.isResubmission
            ? AdvisorEvaluationHistoryAction.RESUBMITTED
            : AdvisorEvaluationHistoryAction.SUBMITTED,
          version: nextVersion,
          actorId: params.actorUserId,
          newState: newState as unknown as Prisma.InputJsonValue,
        },
      });

      return existing;
    });

    const detail = await this.findEvaluationDetailByGroupAndCycle(
      updatedRow.groupId,
      updatedRow.academicCycleId,
    );
    if (!detail) {
      throw new NotFoundError('Evaluation not found after submit');
    }
    return detail;
  }

  async approveEvaluation(params: {
    evaluationId: string;
    expectedVersion: number;
    actorUserId: string;
  }): Promise<AdvisorEvaluationDetailDto> {
    const updatedRow = await prisma.$transaction(async (tx) => {
      const existing = await tx.advisorFinalEvaluation.findUnique({
        where: { id: params.evaluationId },
        include: { students: true },
      });
      if (!existing) {
        throw new NotFoundError('Advisor evaluation not found');
      }
      if (existing.version !== params.expectedVersion) {
        throw new ConflictError('Evaluation version is stale');
      }
      if (existing.status !== AdvisorEvaluationStatus.SUBMITTED) {
        throw new ConflictError(`Cannot approve evaluation in ${existing.status} status`);
      }

      const nextVersion = existing.version + 1;
      const updateResult = await tx.advisorFinalEvaluation.updateMany({
        where: { id: existing.id, version: params.expectedVersion },
        data: {
          status: AdvisorEvaluationStatus.APPROVED,
          version: nextVersion,
          approvedVersion: existing.version,
          approvedById: params.actorUserId,
          approvedAt: new Date(),
          updatedById: params.actorUserId,
        },
      });
      if (updateResult.count !== 1) {
        throw new ConflictError('Concurrent modification detected during approval');
      }

      const newState: AdvisorEvaluationSnapshot = {
        status: 'APPROVED',
        version: nextVersion,
        groupId: existing.groupId,
        academicCycleId: existing.academicCycleId,
        advisorId: existing.advisorId,
        rubricVersion: existing.rubricVersion,
        cp6Mark: toNum(existing.cp6Mark),
        returnReason: existing.returnReason,
        rosterSnapshot: (existing.rosterSnapshot as AdvisorEvaluationRosterMember[] | null) ?? null,
        students: existing.students.map((s) => ({
          studentId: s.studentId,
          cp1Mark: toNum(s.cp1Mark),
          cp2Mark: toNum(s.cp2Mark),
          cp3Mark: toNum(s.cp3Mark),
          cp4Mark: toNum(s.cp4Mark),
          cp5Mark: toNum(s.cp5Mark),
        })),
      };

      await tx.advisorFinalEvaluationHistory.create({
        data: {
          evaluationId: existing.id,
          action: AdvisorEvaluationHistoryAction.APPROVED,
          version: nextVersion,
          actorId: params.actorUserId,
          newState: newState as unknown as Prisma.InputJsonValue,
        },
      });

      return existing;
    });

    const detail = await this.findEvaluationDetailByGroupAndCycle(
      updatedRow.groupId,
      updatedRow.academicCycleId,
    );
    if (!detail) {
      throw new NotFoundError('Evaluation not found after approval');
    }
    return detail;
  }

  async returnEvaluation(params: {
    evaluationId: string;
    expectedVersion: number;
    actorUserId: string;
    reason: string;
  }): Promise<AdvisorEvaluationDetailDto> {
    const updatedRow = await prisma.$transaction(async (tx) => {
      const existing = await tx.advisorFinalEvaluation.findUnique({
        where: { id: params.evaluationId },
        include: { students: true },
      });
      if (!existing) {
        throw new NotFoundError('Advisor evaluation not found');
      }
      if (existing.version !== params.expectedVersion) {
        throw new ConflictError('Evaluation version is stale');
      }
      if (existing.status !== AdvisorEvaluationStatus.SUBMITTED) {
        throw new ConflictError(`Cannot return evaluation in ${existing.status} status`);
      }

      const nextVersion = existing.version + 1;
      const updateResult = await tx.advisorFinalEvaluation.updateMany({
        where: { id: existing.id, version: params.expectedVersion },
        data: {
          status: AdvisorEvaluationStatus.RETURNED,
          version: nextVersion,
          returnReason: params.reason,
          returnedById: params.actorUserId,
          returnedAt: new Date(),
          updatedById: params.actorUserId,
        },
      });
      if (updateResult.count !== 1) {
        throw new ConflictError('Concurrent modification detected during return');
      }

      const newState: AdvisorEvaluationSnapshot = {
        status: 'RETURNED',
        version: nextVersion,
        groupId: existing.groupId,
        academicCycleId: existing.academicCycleId,
        advisorId: existing.advisorId,
        rubricVersion: existing.rubricVersion,
        cp6Mark: toNum(existing.cp6Mark),
        returnReason: params.reason,
        rosterSnapshot: (existing.rosterSnapshot as AdvisorEvaluationRosterMember[] | null) ?? null,
        students: existing.students.map((s) => ({
          studentId: s.studentId,
          cp1Mark: toNum(s.cp1Mark),
          cp2Mark: toNum(s.cp2Mark),
          cp3Mark: toNum(s.cp3Mark),
          cp4Mark: toNum(s.cp4Mark),
          cp5Mark: toNum(s.cp5Mark),
        })),
      };

      await tx.advisorFinalEvaluationHistory.create({
        data: {
          evaluationId: existing.id,
          action: AdvisorEvaluationHistoryAction.RETURNED,
          version: nextVersion,
          actorId: params.actorUserId,
          reason: params.reason,
          newState: newState as unknown as Prisma.InputJsonValue,
        },
      });

      return existing;
    });

    const detail = await this.findEvaluationDetailByGroupAndCycle(
      updatedRow.groupId,
      updatedRow.academicCycleId,
    );
    if (!detail) {
      throw new NotFoundError('Evaluation not found after return');
    }
    return detail;
  }

  async listEvaluationHistory(
    evaluationId: string,
    pageInput: number,
    limitInput: number,
  ): Promise<PaginatedResult<AdvisorEvaluationHistoryEntryDto>> {
    const { page, limit, skip } = normalizePagination(pageInput, limitInput);
    const [total, rows] = await Promise.all([
      prisma.advisorFinalEvaluationHistory.count({ where: { evaluationId } }),
      prisma.advisorFinalEvaluationHistory.findMany({
        where: { evaluationId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: { select: { firstName: true, lastName: true } },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      items: rows.map((r) => ({
        id: r.id,
        evaluationId: r.evaluationId,
        action: r.action,
        actorId: r.actorId,
        actorName: formatUserName(r.actor),
        version: r.version,
        previousState: r.previousState as AdvisorEvaluationSnapshot | null,
        newState: r.newState as unknown as AdvisorEvaluationSnapshot,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }
}
