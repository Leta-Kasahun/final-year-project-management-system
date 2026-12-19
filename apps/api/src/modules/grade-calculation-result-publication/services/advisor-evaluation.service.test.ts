import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '../../../generated/prisma/client.js';
import {
  ConflictError,
  ForbiddenError,
  ValidationError,
} from '../../../shared/exceptions/index.js';
import type { IAdvisorEvaluationRepository } from '../repository/advisor-evaluation.repository.interface.js';
import { normalizePagination } from '../repository/prisma-advisor-evaluation.repository.js';
import { listAdvisorEvaluationsQuerySchema } from '../schemas/advisor-evaluation.schema.js';
import { AdvisorEvaluationService } from './advisor-evaluation.service.js';
import type { AdvisorEvaluationDetailDto } from '../types/advisor-evaluation.types.js';

function createMockRepo(
  overrides: Partial<IAdvisorEvaluationRepository> = {},
): IAdvisorEvaluationRepository {
  return {
    findAdvisorProfileByUserId: vi.fn().mockResolvedValue({
      id: 'adv-1',
      userId: 'user-adv-1',
      departmentId: 'default',
      fullName: 'Dr. Advisor',
    }),
    findDepartmentHeadByUserId: vi.fn().mockResolvedValue({
      id: 'user-dh-1',
      userId: 'user-dh-1',
      departmentId: 'default',
    }),
    findActiveAdvisorAssignment: vi.fn().mockResolvedValue({
      id: 'assign-1',
      advisorId: 'adv-1',
      groupId: 'group-1',
      startedAt: new Date(),
    }),
    findGroupContext: vi.fn().mockResolvedValue({
      id: 'group-1',
      name: 'Group Alpha',
      academicCycleId: 'cycle-1',
      academicCycleName: '2026 Cycle',
      departmentId: 'default',
    }),
    findActiveGroupMembers: vi.fn().mockResolvedValue([
      {
        studentId: 'stu-1',
        studentUserId: 'user-stu-1',
        studentName: 'Alice',
        universityStudentId: 'U001',
      },
    ]),
    listAssignedGroupsForAdvisor: vi.fn().mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    }),
    listEvaluationsForDepartment: vi.fn().mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    }),
    findEvaluationDetailByGroupAndCycle: vi.fn().mockResolvedValue(null),
    upsertDraftEvaluation: vi.fn(),
    submitEvaluation: vi.fn(),
    approveEvaluation: vi.fn(),
    returnEvaluation: vi.fn(),
    listEvaluationHistory: vi.fn().mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    }),
    ...overrides,
  };
}

const baseDraft: AdvisorEvaluationDetailDto = {
  id: 'eval-1',
  groupId: 'group-1',
  groupName: 'Group Alpha',
  academicCycleId: 'cycle-1',
  academicCycleName: '2026 Cycle',
  advisorId: 'adv-1',
  advisorName: 'Dr. Advisor',
  advisorAssignmentId: 'assign-1',
  status: 'DRAFT',
  version: 1,
  rubricVersion: 'M10-AE-RUBRIC-V1',
  cp6Mark: 2.5,
  rosterCount: 1,
  submittedAt: null,
  submittedById: null,
  returnedAt: null,
  returnedById: null,
  returnReason: null,
  approvedAt: null,
  approvedById: null,
  submittedVersion: null,
  approvedVersion: null,
  updatedAt: new Date().toISOString(),
  students: [
    {
      studentId: 'stu-1',
      studentName: 'Alice',
      universityStudentId: 'U001',
      cp1Mark: 2.5,
      cp2Mark: 2.5,
      cp3Mark: 3.5,
      cp4Mark: 3.5,
      cp5Mark: 2.5,
      advisorEvaluationMark: 17,
    },
  ],
  currentRoster: [],
  canEdit: true,
  canSubmit: true,
  canApprove: false,
  canReturn: false,
};

describe('AdvisorEvaluationService Authorization & Workflow', () => {
  it('blocks unassigned advisor from reading or saving draft', async () => {
    const repo = createMockRepo({
      findActiveAdvisorAssignment: vi.fn().mockResolvedValue(null),
    });
    const service = new AdvisorEvaluationService(repo);
    await expect(
      service.getEvaluationByGroup(
        { id: 'user-adv-1', role: UserRole.ADVISOR },
        'group-1',
      ),
    ).rejects.toThrow(ForbiddenError);
  });

  it('blocks reassigned advisor from taking over previous advisor evaluation', async () => {
    const repo = createMockRepo({
      findEvaluationDetailByGroupAndCycle: vi.fn().mockResolvedValue({
        ...baseDraft,
        advisorId: 'adv-previous',
      }),
    });
    const service = new AdvisorEvaluationService(repo);
    await expect(
      service.getEvaluationByGroup(
        { id: 'user-adv-1', role: UserRole.ADVISOR },
        'group-1',
      ),
    ).rejects.toThrow(ForbiddenError);
  });

  it('blocks examiner and student from listing or approving evaluations', async () => {
    const repo = createMockRepo();
    const service = new AdvisorEvaluationService(repo);
    await expect(
      service.listEvaluations(
        { id: 'user-examiner', role: UserRole.EXAMINER_COMMITTEE },
        { page: 1, limit: 20 },
      ),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      service.approveEvaluation(
        { id: 'user-student', role: UserRole.STUDENT },
        'group-1',
        { expectedVersion: 2 },
      ),
    ).rejects.toThrow(ForbiddenError);
  });

  it('rejects incomplete submission when CP6 or student scores are missing', async () => {
    const repo = createMockRepo({
      findEvaluationDetailByGroupAndCycle: vi.fn().mockResolvedValue({
        ...baseDraft,
        cp6Mark: null,
      }),
    });
    const service = new AdvisorEvaluationService(repo);
    await expect(
      service.submitEvaluation(
        { id: 'user-adv-1', role: UserRole.ADVISOR },
        'group-1',
        { expectedVersion: 1 },
      ),
    ).rejects.toThrow(ValidationError);
  });

  it('rejects submission of already APPROVED evaluation', async () => {
    const repo = createMockRepo({
      findEvaluationDetailByGroupAndCycle: vi.fn().mockResolvedValue({
        ...baseDraft,
        status: 'APPROVED',
      }),
    });
    const service = new AdvisorEvaluationService(repo);
    await expect(
      service.submitEvaluation(
        { id: 'user-adv-1', role: UserRole.ADVISOR },
        'group-1',
        { expectedVersion: 1 },
      ),
    ).rejects.toThrow(ConflictError);
  });

  it('allows Department Head to approve and return submitted evaluation', async () => {
    const repo = createMockRepo({
      findEvaluationDetailByGroupAndCycle: vi.fn().mockResolvedValue({
        ...baseDraft,
        status: 'SUBMITTED',
        version: 2,
      }),
      approveEvaluation: vi.fn().mockResolvedValue({
        ...baseDraft,
        status: 'APPROVED',
        version: 3,
        approvedVersion: 2,
      }),
      returnEvaluation: vi.fn().mockResolvedValue({
        ...baseDraft,
        status: 'RETURNED',
        version: 3,
        returnReason: 'Please clarify CP3',
      }),
    });
    const service = new AdvisorEvaluationService(repo);

    const approved = await service.approveEvaluation(
      { id: 'user-dh-1', role: UserRole.DEPARTMENT_HEAD },
      'group-1',
      { expectedVersion: 2 },
    );
    expect(approved.status).toBe('APPROVED');

    const returned = await service.returnEvaluation(
      { id: 'user-dh-1', role: UserRole.DEPARTMENT_HEAD },
      'group-1',
      { expectedVersion: 2, reason: 'Please clarify CP3' },
    );
    expect(returned.status).toBe('RETURNED');
  });

  it('computes safe skip/take pagination defaults when query params are omitted or varied', () => {
    const parsedEmpty = listAdvisorEvaluationsQuerySchema.parse({});
    expect(parsedEmpty.page).toBe(1);
    expect(parsedEmpty.limit).toBe(20);

    expect(normalizePagination(undefined, undefined)).toEqual({
      page: 1,
      limit: 20,
      skip: 0,
    });
    expect(normalizePagination(1, 10)).toEqual({
      page: 1,
      limit: 10,
      skip: 0,
    });
    expect(normalizePagination(3, 15)).toEqual({
      page: 3,
      limit: 15,
      skip: 30,
    });
    expect(normalizePagination(0, -5)).toEqual({
      page: 1,
      limit: 20,
      skip: 0,
    });
  });
});
