import {
  AppealComponentType,
  type AppealCorrectionStatus,
  type AppealStatus,
  type Prisma,
  UserRole,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import {
  ForbiddenError,
  NotFoundError,
} from "../../../shared/exceptions/index.js";
import {
  appealRepository,
  mapAppealDetail,
  userSummarySelect,
} from "../repository/appeal.repository.js";
import type { AppealActor } from "../types/appeal.types.js";
import { redactAppealForViewer } from "./appeal-rules.util.js";

export interface ListAppealsFilter {
  page: number;
  limit: number;
  status?: AppealStatus | undefined;
  componentType?: AppealComponentType | undefined;
  correctionStatus?: AppealCorrectionStatus | undefined;
  search?: string | undefined;
}

function applyCommonFilters(
  base: Prisma.AppealWhereInput,
  filters: ListAppealsFilter,
): Prisma.AppealWhereInput {
  const andClauses: Prisma.AppealWhereInput[] = [base];

  if (filters.status) {
    andClauses.push({ status: filters.status });
  }
  if (filters.correctionStatus) {
    andClauses.push({ correctionStatus: filters.correctionStatus });
  }
  if (filters.componentType) {
    andClauses.push({
      components: { some: { componentType: filters.componentType } },
    });
  }
  if (filters.search) {
    const q = filters.search.trim();
    andClauses.push({
      OR: [
        { referenceCode: { contains: q, mode: "insensitive" } },
        { student: { user: { firstName: { contains: q, mode: "insensitive" } } } },
        { student: { user: { lastName: { contains: q, mode: "insensitive" } } } },
        { student: { user: { studentId: { contains: q, mode: "insensitive" } } } },
        { group: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  return andClauses.length === 1 ? base : { AND: andClauses };
}

export const appealQueryService = {
  async listStudentAppeals(actor: AppealActor, filters: ListAppealsFilter) {
    const where = applyCommonFilters(
      { studentUserId: actor.userId },
      filters,
    );
    return appealRepository.findManyPaginated(where, filters.page, filters.limit);
  },

  async listDepartmentAppeals(filters: ListAppealsFilter) {
    const where = applyCommonFilters({ finalResultId: { not: null } }, filters);
    return appealRepository.findManyPaginated(where, filters.page, filters.limit);
  },

  async listAssignedAppeals(actor: AppealActor, filters: ListAppealsFilter) {
    const where = applyCommonFilters(
      { assignedCommitteeUserId: actor.userId },
      filters,
    );
    return appealRepository.findManyPaginated(where, filters.page, filters.limit);
  },

  async listAdvisorDisputes(actor: AppealActor, filters: ListAppealsFilter) {
    const advisor = await prisma.advisor.findUnique({
      where: { userId: actor.userId },
      select: { id: true },
    });
    if (!advisor) {
      return {
        items: [],
        total: 0,
        page: filters.page,
        limit: filters.limit,
        totalPages: 1,
      };
    }

    const where = applyCommonFilters(
      {
        components: {
          some: { componentType: AppealComponentType.ADVISOR_EVALUATION },
        },
        group: {
          advisorAssignments: {
            some: { advisorId: advisor.id, endedAt: null },
          },
        },
      },
      filters,
    );
    return appealRepository.findManyPaginated(where, filters.page, filters.limit);
  },

  async getAppealDetail(actor: AppealActor, appealId: string) {
    const row = await appealRepository.findDetailById(appealId);
    if (!row) {
      throw new NotFoundError("Appeal not found.");
    }

    const detail = mapAppealDetail(row);

    if (actor.role === UserRole.DEPARTMENT_HEAD) {
      return detail;
    }
    if (
      actor.role === UserRole.STUDENT &&
      row.studentUserId === actor.userId
    ) {
      return redactAppealForViewer(detail, UserRole.STUDENT);
    }
    if (
      actor.role === UserRole.EXAMINER_COMMITTEE &&
      row.assignedCommitteeUserId === actor.userId
    ) {
      return detail;
    }
    if (
      actor.role === UserRole.ADVISOR &&
      detail.originalAdvisorUserId === actor.userId &&
      detail.challengedComponents.includes(
        AppealComponentType.ADVISOR_EVALUATION,
      )
    ) {
      return {
        ...detail,
        departmentHeadInternalNotes: undefined,
        reviews: [],
        history: detail.history.filter((h) => !h.isInternal),
      };
    }
    if (row.independentReviewerUserId === actor.userId) {
      return detail;
    }

    throw new ForbiddenError("You are not authorized to view this appeal.");
  },

  async listCommittees() {
    const users = await prisma.user.findMany({
      where: { role: UserRole.EXAMINER_COMMITTEE, isActive: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: userSummarySelect,
    });
    return users.map((u) => ({
      ...u,
      fullName: `${u.firstName} ${u.lastName}`.trim(),
    }));
  },

  async listIndependentReviewers() {
    const users = await prisma.user.findMany({
      where: {
        role: { in: [UserRole.EXAMINER_COMMITTEE, UserRole.ADVISOR] },
        isActive: true,
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      select: userSummarySelect,
    });
    return users.map((u) => ({
      ...u,
      fullName: `${u.firstName} ${u.lastName}`.trim(),
    }));
  },
};
