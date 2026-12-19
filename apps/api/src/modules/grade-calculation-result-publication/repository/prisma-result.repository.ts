import {
  DefenseStatus,
  GradeStatus,
  Prisma,
  ResultHistoryAction,
  ResultStatus,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import { AuditAction, AuditEntityType } from "../../../shared/enums/index.js";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/exceptions/index.js";
import { calculateFinalGrade } from "../services/grade-calculation.service.js";
import type {
  ExaminerAssignmentScope,
  FinalResultRecord,
  IExaminerAssignmentReader,
  PaginatedResult,
  PublishBatchSummary,
  ResultFilterOptions,
  ResultHistoryRecord,
  StudentPaginationParams,
  StudentPublishedResultRecord,
  UpstreamFilterOptions,
  UpstreamGradingRecord,
} from "../types/index.js";
import {
  finalResultInclude,
  isUuid,
  studentPublishedResultInclude,
  toFinalResultRecord,
  toResultHistoryRecord,
  toResultSnapshot,
  toSnapshotJson,
  toStudentPublishedResultRecord,
  toUpstreamGradingRecord,
  upstreamGradeInclude,
} from "./prisma-result.mapper.js";
import { publishLockedResultTx } from "./prisma-result-write.helper.js";
import type {
  CreateDraftResultInput,
  FinalizeResultInput,
  IResultRepository,
  PublishBatchRepoInput,
  PublishResultInput,
  UpdateDraftIndividualMarkInput,
} from "./result.repository.interface.js";

function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

/**
 * PostgreSQL/Prisma implementation of IResultRepository and IExaminerAssignmentReader.
 */
export class PrismaResultRepository
  implements IResultRepository, IExaminerAssignmentReader
{
  async findById(id: string): Promise<FinalResultRecord | null> {
    if (!isUuid(id)) return null;
    const row = await prisma.finalResult.findUnique({
      where: { id },
      include: finalResultInclude,
    });
    return row ? toFinalResultRecord(row) : null;
  }

  async findByGradeId(gradeId: string): Promise<FinalResultRecord | null> {
    if (!isUuid(gradeId)) return null;
    const row = await prisma.finalResult.findUnique({
      where: { gradeId },
      include: finalResultInclude,
    });
    return row ? toFinalResultRecord(row) : null;
  }

  async findAllByDefenseRecordId(
    defenseRecordId: string,
  ): Promise<FinalResultRecord[]> {
    if (!isUuid(defenseRecordId)) return [];
    const rows = await prisma.finalResult.findMany({
      where: { defenseRecordId },
      include: finalResultInclude,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    return rows.map(toFinalResultRecord);
  }

  async findByDefenseAndStudentProfile(
    defenseRecordId: string,
    studentProfileId: string,
  ): Promise<FinalResultRecord | null> {
    if (!isUuid(defenseRecordId) || !isUuid(studentProfileId)) return null;
    const row = await prisma.finalResult.findUnique({
      where: {
        defenseRecordId_studentProfileId: {
          defenseRecordId,
          studentProfileId,
        },
      },
      include: finalResultInclude,
    });
    return row ? toFinalResultRecord(row) : null;
  }

  async listResults(
    filters: ResultFilterOptions,
  ): Promise<PaginatedResult<FinalResultRecord>> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.max(1, filters.limit ?? 20);

    if (
      (filters.academicCycleId && !isUuid(filters.academicCycleId)) ||
      (filters.groupId && !isUuid(filters.groupId)) ||
      (filters.examinerId && !isUuid(filters.examinerId))
    ) {
      return { items: [], total: 0, page, limit, totalPages: 1 };
    }

    const search = filters.search?.trim();
    const where: Prisma.FinalResultWhereInput = {
      ...(filters.status ? { status: filters.status as ResultStatus } : {}),
      ...(filters.academicCycleId
        ? { academicCycleId: filters.academicCycleId }
        : {}),
      ...(filters.groupId ? { groupId: filters.groupId } : {}),
      ...(filters.examinerId
        ? { defenseRecord: { examinerId: filters.examinerId } }
        : {}),
      ...(search
        ? {
            OR: [
              {
                studentUser: {
                  OR: [
                    { firstName: { contains: search, mode: "insensitive" } },
                    { lastName: { contains: search, mode: "insensitive" } },
                    { studentId: { contains: search, mode: "insensitive" } },
                  ],
                },
              },
              {
                defenseRecord: {
                  approvedTitle: {
                    title: { contains: search, mode: "insensitive" },
                  },
                },
              },
              ...(isUuid(search) ? [{ groupId: search }] : []),
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.finalResult.findMany({
        where,
        include: finalResultInclude,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.finalResult.count({ where }),
    ]);

    return {
      items: rows.map(toFinalResultRecord),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async listAcademicCycles(): Promise<
    { id: string; name: string; startDate: string; endDate: string; createdAt: string }[]
  > {
    const rows = await prisma.academicCycle.findMany({
      select: {
        id: true,
        name: true,
        startDate: true,
        endDate: true,
        createdAt: true,
      },
      orderBy: [{ startDate: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      startDate: row.startDate.toISOString(),
      endDate: row.endDate.toISOString(),
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async listPublishedResultsForStudent(
    studentUserId: string,
    pagination: StudentPaginationParams,
  ): Promise<PaginatedResult<StudentPublishedResultRecord>> {
    const page = Math.max(1, pagination.page);
    const limit = Math.max(1, pagination.limit);

    if (!isUuid(studentUserId)) {
      return { items: [], total: 0, page, limit, totalPages: 1 };
    }

    const studentProfile = await prisma.student.findUnique({
      where: { userId: studentUserId },
      select: { id: true, userId: true },
    });

    if (!studentProfile) {
      return { items: [], total: 0, page, limit, totalPages: 1 };
    }

    const where: Prisma.FinalResultWhereInput = {
      studentProfileId: studentProfile.id,
      studentUserId: studentProfile.userId,
      status: ResultStatus.PUBLISHED,
    };

    const [rows, total] = await Promise.all([
      prisma.finalResult.findMany({
        where,
        include: studentPublishedResultInclude,
        orderBy: [
          { publishedAt: "desc" },
          { createdAt: "desc" },
          { id: "asc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.finalResult.count({ where }),
    ]);

    return {
      items: rows.map(toStudentPublishedResultRecord),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async doesDefenseRecordExist(defenseRecordId: string): Promise<boolean> {
    if (!isUuid(defenseRecordId)) return false;
    const count = await prisma.defenseRecord.count({
      where: { id: defenseRecordId },
    });
    return count > 0;
  }

  async doesProjectGroupExist(groupId: string): Promise<boolean> {
    if (!isUuid(groupId)) return false;
    const count = await prisma.projectGroup.count({
      where: { id: groupId },
    });
    return count > 0;
  }

  async findUpstreamGradingRecordByGradeId(
    gradeId: string,
  ): Promise<UpstreamGradingRecord | null> {
    if (!isUuid(gradeId)) return null;
    const row = await prisma.grade.findUnique({
      where: { id: gradeId },
      include: upstreamGradeInclude,
    });
    return row ? toUpstreamGradingRecord(row) : null;
  }

  async listUpstreamGradingRecordsByDefenseId(
    defenseRecordId: string,
  ): Promise<UpstreamGradingRecord[]> {
    if (!isUuid(defenseRecordId)) return [];
    const rows = await prisma.grade.findMany({
      where: { defenseRecordId },
      include: upstreamGradeInclude,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    return rows.map(toUpstreamGradingRecord);
  }

  async listUpstreamGradingRecords(
    filters: UpstreamFilterOptions,
  ): Promise<UpstreamGradingRecord[]> {
    if (
      (filters.defenseRecordId && !isUuid(filters.defenseRecordId)) ||
      (filters.academicCycleId && !isUuid(filters.academicCycleId)) ||
      (filters.groupId && !isUuid(filters.groupId)) ||
      (filters.examinerId && !isUuid(filters.examinerId))
    ) {
      return [];
    }

    const where: Prisma.GradeWhereInput = {
      ...(filters.defenseRecordId
        ? { defenseRecordId: filters.defenseRecordId }
        : {}),
      ...(filters.academicCycleId
        ? { academicCycleId: filters.academicCycleId }
        : {}),
      ...(filters.groupId ? { groupId: filters.groupId } : {}),
      ...(filters.examinerId
        ? { defenseRecord: { examinerId: filters.examinerId } }
        : {}),
    };

    const rows = await prisma.grade.findMany({
      where,
      include: upstreamGradeInclude,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    return rows.map(toUpstreamGradingRecord);
  }

  async isExaminerAssigned(
    examinerId: string,
    defenseRecordId: string,
  ): Promise<boolean> {
    if (!isUuid(examinerId) || !isUuid(defenseRecordId)) return false;
    // Fail-closed until UD-M10-15 confirms whether Grade.examinerId fallback is permitted.
    const count = await prisma.defenseRecord.count({
      where: { id: defenseRecordId, examinerId },
    });
    return count > 0;
  }

  isExaminerAssignedToDefense(
    examinerUserId: string,
    defenseRecordId: string,
  ): Promise<boolean> {
    return this.isExaminerAssigned(examinerUserId, defenseRecordId);
  }

  async getExaminerAssignmentScope(
    examinerUserId: string,
    defenseRecordId: string,
  ): Promise<ExaminerAssignmentScope | null> {
    if (!isUuid(examinerUserId) || !isUuid(defenseRecordId)) return null;
    const defense = await prisma.defenseRecord.findUnique({
      where: { id: defenseRecordId },
      select: {
        examinerId: true,
        grades: {
          where: { examinerId: examinerUserId },
          select: { id: true },
          take: 1,
        },
      },
    });
    if (!defense) return null;

    const assignedViaDefense = defense.examinerId === examinerUserId;
    const assignedViaGrade = defense.grades.length > 0;
    if (!assignedViaDefense && !assignedViaGrade) return null;

    return {
      examinerUserId,
      defenseRecordId,
      assignedViaDefense,
      assignedViaGrade,
      isAssigned: assignedViaDefense,
    };
  }

  async listAssignedDefenseIds(examinerUserId: string): Promise<string[]> {
    if (!isUuid(examinerUserId)) return [];
    const defenses = await prisma.defenseRecord.findMany({
      where: { examinerId: examinerUserId },
      select: { id: true },
      orderBy: { createdAt: "asc" },
    });
    return defenses.map((d) => d.id);
  }

  async createDraftResult(
    input: CreateDraftResultInput,
  ): Promise<FinalResultRecord> {
    const { upstream, actorId } = input;
    try {
      return await prisma.$transaction(async (tx) => {
        const grade = await tx.grade.findUnique({
          where: { id: upstream.gradeId },
          include: {
            student: { select: { userId: true } },
            defenseRecord: { select: { academicCycleId: true, groupId: true } },
          },
        });
        if (!grade) {
          throw new NotFoundError("Upstream defense grade record not found");
        }
        if (
          grade.defenseRecordId !== upstream.defenseRecordId ||
          grade.academicCycleId !== upstream.academicCycleId ||
          grade.groupId !== upstream.groupId ||
          grade.defenseRecord.academicCycleId !== upstream.academicCycleId ||
          grade.defenseRecord.groupId !== upstream.groupId ||
          grade.studentId !== upstream.studentProfileId ||
          grade.student.userId !== upstream.studentUserId
        ) {
          throw new ConflictError("Upstream grading record identity mismatch");
        }

        const createdRow = await tx.finalResult.create({
          data: {
            ...(isUuid(input.id) ? { id: input.id } : {}),
            gradeId: upstream.gradeId,
            defenseRecordId: upstream.defenseRecordId,
            academicCycleId: upstream.academicCycleId,
            groupId: upstream.groupId,
            studentProfileId: upstream.studentProfileId,
            studentUserId: upstream.studentUserId,
            sourceGradeVersion: upstream.gradeVersion,
            documentationMark: upstream.documentationMark,
            implementationMark: upstream.implementationMark,
            proposalMark: upstream.proposalMark,
            individualMark: upstream.individualMark,
            totalMark: null,
            status: ResultStatus.DRAFT,
            version: 1,
          },
          include: finalResultInclude,
        });

        const created = toFinalResultRecord(createdRow);
        await tx.resultHistory.create({
          data: {
            resultId: created.id,
            action: ResultHistoryAction.CREATED,
            actorId,
            previousState: Prisma.JsonNull,
            newState: toSnapshotJson(toResultSnapshot(created)),
            version: created.version,
            ...(input.reason ? { reason: input.reason } : {}),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId,
            action: AuditAction.RESULT_DRAFT_CREATED,
            entityType: AuditEntityType.FINAL_RESULT,
            entityId: created.id,
            metadata: {
              gradeId: created.gradeId,
              defenseRecordId: created.defenseRecordId,
              sourceGradeVersion: created.sourceGradeVersion,
            },
          },
        });

        return created;
      });
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw new ConflictError(
          "A result record already exists for this grade, defense student, or student cycle",
        );
      }
      throw err;
    }
  }

  async updateDraftIndividualMark(
    input: UpdateDraftIndividualMarkInput,
  ): Promise<FinalResultRecord> {
    if (!isUuid(input.resultId)) {
      throw new NotFoundError("Result record not found");
    }

    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "FinalResult"
        WHERE "id" = ${input.resultId}::uuid
        FOR UPDATE
      `;

      const existingRow = await tx.finalResult.findUnique({
        where: { id: input.resultId },
        include: finalResultInclude,
      });
      if (!existingRow) {
        throw new NotFoundError("Result record not found");
      }
      if (existingRow.status !== ResultStatus.DRAFT) {
        throw new ConflictError("Cannot modify a finalized or published result");
      }
      if (existingRow.version !== input.expectedVersion) {
        throw new ConflictError("Result version conflict; please refresh");
      }

      const previousState = toResultSnapshot(toFinalResultRecord(existingRow));
      const updatedCount = await tx.finalResult.updateMany({
        where: {
          id: existingRow.id,
          version: input.expectedVersion,
          status: ResultStatus.DRAFT,
        },
        data: {
          individualMark: input.individualMark,
          version: { increment: 1 },
        },
      });
      if (updatedCount.count === 0) {
        throw new ConflictError("Result version conflict; please refresh");
      }

      const updatedRow = await tx.finalResult.findUniqueOrThrow({
        where: { id: existingRow.id },
        include: finalResultInclude,
      });
      const updated = toFinalResultRecord(updatedRow);

      await tx.resultHistory.create({
        data: {
          resultId: updated.id,
          action: ResultHistoryAction.DRAFT_UPDATED,
          actorId: input.actorId,
          previousState: toSnapshotJson(previousState),
          newState: toSnapshotJson(toResultSnapshot(updated)),
          version: updated.version,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: input.actorId,
          action: AuditAction.RESULT_INDIVIDUAL_MARK_UPDATED,
          entityType: AuditEntityType.FINAL_RESULT,
          entityId: updated.id,
          metadata: {
            individualMark: input.individualMark,
            version: updated.version,
          },
        },
      });

      return updated;
    });
  }

  async finalizeResultAtomically(
    input: FinalizeResultInput,
  ): Promise<FinalResultRecord> {
    if (!isUuid(input.resultId)) {
      throw new NotFoundError("Result record not found");
    }

    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "FinalResult"
        WHERE "id" = ${input.resultId}::uuid
        FOR UPDATE
      `;

      const existingRow = await tx.finalResult.findUnique({
        where: { id: input.resultId },
        include: {
          ...finalResultInclude,
          grade: {
            select: {
              id: true,
              defenseRecordId: true,
              status: true,
              gradeVersion: true,
              defenseRecord: { select: { status: true } },
            },
          },
        },
      });
      if (!existingRow) {
        throw new NotFoundError("Result record not found");
      }
      if (existingRow.status !== ResultStatus.DRAFT) {
        throw new ConflictError("Result is already finalized or published");
      }
      if (existingRow.version !== input.expectedVersion) {
        throw new ConflictError("Result version conflict; please refresh");
      }

      const { grade } = existingRow;
      if (
        grade.id !== existingRow.gradeId ||
        grade.defenseRecordId !== existingRow.defenseRecordId
      ) {
        throw new ConflictError("Upstream grading record identity mismatch");
      }
      if (grade.defenseRecord.status !== DefenseStatus.COMPLETED) {
        throw new ValidationError(
          "Cannot finalize result before final defense is completed",
        );
      }
      if (grade.status !== GradeStatus.SUBMITTED) {
        throw new ValidationError(
          "Cannot finalize result before upstream student grade is submitted",
        );
      }
      if (grade.gradeVersion !== existingRow.sourceGradeVersion) {
        throw new ConflictError(
          "Source grading record has changed; please refresh before finalizing",
        );
      }

      const calculated = calculateFinalGrade({
        documentation: input.documentationMark,
        implementation: input.implementationMark,
        proposal: input.proposalMark,
        individual: input.individualMark,
      });

      const previousState = toResultSnapshot(toFinalResultRecord(existingRow));
      const updatedCount = await tx.finalResult.updateMany({
        where: {
          id: existingRow.id,
          version: input.expectedVersion,
          status: ResultStatus.DRAFT,
        },
        data: {
          documentationMark: calculated.documentation,
          implementationMark: calculated.implementation,
          proposalMark: calculated.proposal,
          individualMark: calculated.individual,
          totalMark: calculated.total,
          status: ResultStatus.FINALIZED,
          version: { increment: 1 },
          finalizedById: input.actorId,
          finalizedAt: new Date(),
          ...(input.advisorEvaluationSource
            ? {
                advisorEvaluationId: input.advisorEvaluationSource.evaluationId,
                advisorEvaluationVersion: input.advisorEvaluationSource.approvedVersion,
                advisorEvaluationRubricVersion: input.advisorEvaluationSource.rubricVersion,
                advisorEvaluationSnapshot:
                  input.advisorEvaluationSource as unknown as Prisma.InputJsonValue,
              }
            : {}),
        },
      });
      if (updatedCount.count === 0) {
        throw new ConflictError("Result version conflict; please refresh");
      }

      const finalizedRow = await tx.finalResult.findUniqueOrThrow({
        where: { id: existingRow.id },
        include: finalResultInclude,
      });
      const finalized = toFinalResultRecord(finalizedRow);

      await tx.resultHistory.create({
        data: {
          resultId: finalized.id,
          action: ResultHistoryAction.FINALIZED,
          actorId: input.actorId,
          previousState: toSnapshotJson(previousState),
          newState: toSnapshotJson(toResultSnapshot(finalized)),
          version: finalized.version,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: input.actorId,
          action: AuditAction.RESULT_FINALIZED,
          entityType: AuditEntityType.FINAL_RESULT,
          entityId: finalized.id,
          metadata: {
            gradeId: finalized.gradeId,
            defenseRecordId: finalized.defenseRecordId,
            totalMark: calculated.total,
            version: finalized.version,
          },
        },
      });

      return finalized;
    });
  }

  async publishResultAtomically(
    input: PublishResultInput,
  ): Promise<FinalResultRecord> {
    if (!isUuid(input.resultId)) {
      throw new NotFoundError("Result record not found");
    }

    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "FinalResult"
        WHERE "id" = ${input.resultId}::uuid
        FOR UPDATE
      `;

      const existingRow = await tx.finalResult.findUnique({
        where: { id: input.resultId },
        include: finalResultInclude,
      });

      return publishLockedResultTx(
        tx,
        existingRow ?? undefined,
        input.expectedVersion,
        input.actorId,
      );
    });
  }

  async publishBatchAtomically(
    input: PublishBatchRepoInput,
  ): Promise<PublishBatchSummary> {
    if (input.items.length === 0) {
      throw new ValidationError("Select at least one finalized result to publish");
    }
    if (
      (input.defenseRecordId && !isUuid(input.defenseRecordId)) ||
      (input.groupId && !isUuid(input.groupId))
    ) {
      throw new NotFoundError("Batch publication scope record not found");
    }

    const sortedItems = [...input.items].sort((a, b) =>
      a.resultId.localeCompare(b.resultId),
    );
    const sortedIds = sortedItems.map((item) => item.resultId);
    if (sortedIds.some((id) => !isUuid(id))) {
      throw new NotFoundError("Result record not found");
    }
    if (new Set(sortedIds).size !== sortedIds.length) {
      throw new ValidationError(
        "Duplicate resultId entries are not allowed in a batch",
      );
    }

    return prisma.$transaction(async (tx) => {
      if (input.defenseRecordId) {
        const defense = await tx.defenseRecord.findUnique({
          where: { id: input.defenseRecordId },
          select: { id: true, groupId: true },
        });
        if (!defense) {
          throw new NotFoundError("Defense record not found");
        }
        if (input.groupId && defense.groupId !== input.groupId) {
          throw new ValidationError(
            "Defense record does not belong to the specified project group",
          );
        }
      }
      if (input.groupId) {
        const groupExists = await tx.projectGroup.count({
          where: { id: input.groupId },
        });
        if (groupExists === 0) {
          throw new NotFoundError("Project group not found");
        }
      }

      await tx.$queryRaw`
        SELECT "id" FROM "FinalResult"
        WHERE "id" = ANY(${sortedIds}::uuid[])
        ORDER BY "id" ASC
        FOR UPDATE
      `;

      const rows = await tx.finalResult.findMany({
        where: { id: { in: sortedIds } },
        include: finalResultInclude,
      });
      const rowById = new Map(rows.map((row) => [row.id, row]));

      const publishedItems: FinalResultRecord[] = [];
      for (const item of sortedItems) {
        const row = rowById.get(item.resultId);
        if (
          row &&
          ((input.defenseRecordId &&
            row.defenseRecordId !== input.defenseRecordId) ||
            (input.groupId && row.groupId !== input.groupId))
        ) {
          throw new ValidationError(
            "Selected result does not belong to the specified defense or group scope",
          );
        }

        const published = await publishLockedResultTx(
          tx,
          row,
          item.expectedVersion,
          input.actorId,
          {
            batch: true,
            batchSize: sortedItems.length,
            ...(input.defenseRecordId
              ? { scopeDefenseRecordId: input.defenseRecordId }
              : {}),
            ...(input.groupId ? { scopeGroupId: input.groupId } : {}),
          },
        );
        publishedItems.push(published);
      }

      return {
        mode: "ATOMIC",
        publishedCount: publishedItems.length,
        scope: {
          ...(input.defenseRecordId !== undefined
            ? { defenseRecordId: input.defenseRecordId }
            : {}),
          ...(input.groupId !== undefined ? { groupId: input.groupId } : {}),
        },
        items: publishedItems,
      };
    });
  }

  async findHistoryByResultId(
    resultId: string,
  ): Promise<ResultHistoryRecord[]> {
    if (!isUuid(resultId)) return [];
    const rows = await prisma.resultHistory.findMany({
      where: { resultId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    return rows.map(toResultHistoryRecord);
  }
}
