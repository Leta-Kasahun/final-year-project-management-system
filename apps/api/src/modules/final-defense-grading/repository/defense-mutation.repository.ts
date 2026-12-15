import {
  DefenseHistoryAction,
  DefenseStatus,
  GradeComponentType,
  GradeStatus,
  type Prisma,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../../shared/index.js";
import {
  GRADE_COMPONENT_MAXIMA,
  type DefenseRequestContext,
} from "../types/index.js";
import { defenseDetailInclude } from "./defense.selects.js";

const ALL_COMPONENT_TYPES: readonly GradeComponentType[] = [
  GradeComponentType.DOCUMENTATION,
  GradeComponentType.IMPLEMENTATION,
  GradeComponentType.PROPOSAL,
  GradeComponentType.INDIVIDUAL,
];

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

async function writeAudit(
  tx: Prisma.TransactionClient,
  ctx: DefenseRequestContext,
  action: AuditAction,
  entityType: AuditEntityType,
  entityId: string,
  metadata?: Prisma.InputJsonValue,
) {
  await tx.auditLog.create({
    data: {
      actorId: ctx.actorId,
      action,
      entityType,
      entityId,
      ...(metadata !== undefined ? { metadata } : {}),
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    },
  });
}

export interface CreateDefenseRepoInput {
  readonly groupId: string;
  readonly academicCycleId: string;
  readonly approvedTitleId: string | null;
  readonly examinerId: string | null;
  readonly defenseDate?: Date | undefined;
  readonly venue?: string | undefined;
  readonly notes?: string | undefined;
  readonly studentIds: readonly string[];
  readonly ctx: DefenseRequestContext;
}

export interface UpdateDefenseRepoInput {
  readonly defenseId: string;
  readonly examinerId?: string | null | undefined;
  readonly defenseDate?: Date | null | undefined;
  readonly venue?: string | null | undefined;
  readonly notes?: string | null | undefined;
  readonly status?: DefenseStatus | undefined;
  readonly ctx: DefenseRequestContext;
}

export interface GradeEntryMutationInput {
  readonly studentId: string;
  readonly expectedVersion?: number | undefined;
  readonly documentationMark?: number | null | undefined;
  readonly implementationMark?: number | null | undefined;
  readonly proposalMark?: number | null | undefined;
  readonly individualMark?: number | null | undefined;
  readonly comments?: string | null | undefined;
  readonly componentComments?:
    | Partial<Record<GradeComponentType, string | null | undefined>>
    | undefined;
}

export const defenseMutationRepository = {
  createDefense(input: CreateDefenseRepoInput) {
    return prisma.$transaction(async (tx) => {
      const defense = await tx.defenseRecord.create({
        data: {
          groupId: input.groupId,
          academicCycleId: input.academicCycleId,
          approvedTitleId: input.approvedTitleId,
          examinerId: input.examinerId,
          createdById: input.ctx.actorId,
          ...(input.defenseDate !== undefined
            ? { defenseDate: input.defenseDate }
            : {}),
          ...(input.venue !== undefined ? { venue: input.venue } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          status: DefenseStatus.SCHEDULED,
        },
      });

      const gradeExaminerId = input.examinerId ?? input.ctx.actorId;

      for (const studentId of input.studentIds) {
        await tx.grade.create({
          data: {
            defenseRecordId: defense.id,
            academicCycleId: input.academicCycleId,
            groupId: input.groupId,
            studentId,
            examinerId: gradeExaminerId,
            status: GradeStatus.DRAFT,
            components: {
              create: ALL_COMPONENT_TYPES.map((component) => ({
                component,
                maxScore: GRADE_COMPONENT_MAXIMA[component],
                score: null,
                evaluatorId: gradeExaminerId,
              })),
            },
          },
        });
      }

      await tx.defenseHistory.create({
        data: {
          defenseRecordId: defense.id,
          action: DefenseHistoryAction.DEFENSE_CREATED,
          actorId: input.ctx.actorId,
          previousStatus: null,
          newStatus: DefenseStatus.SCHEDULED,
          snapshot: {
            groupId: input.groupId,
            examinerId: input.examinerId,
            venue: input.venue ?? null,
            defenseDate: input.defenseDate?.toISOString() ?? null,
            memberCount: input.studentIds.length,
          },
        },
      });

      await writeAudit(
        tx,
        input.ctx,
        AuditAction.DEFENSE_RECORD_CREATED,
        AuditEntityType.DEFENSE_RECORD,
        defense.id,
        {
          groupId: input.groupId,
          examinerId: input.examinerId,
        },
      );

      return tx.defenseRecord.findUniqueOrThrow({
        where: { id: defense.id },
        include: defenseDetailInclude,
      });
    });
  },

  updateDefense(input: UpdateDefenseRepoInput) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.defenseRecord.findUnique({
        where: { id: input.defenseId },
        include: {
          grades: {
            select: { id: true, status: true },
          },
        },
      });

      if (!existing) {
        throw new NotFoundError("Defense record not found");
      }

      if (existing.status === DefenseStatus.CANCELLED) {
        throw new ConflictError("Cancelled defense records cannot be modified");
      }

      if (input.status !== undefined) {
        if (
          input.status === DefenseStatus.CANCELLED &&
          existing.grades.some((g) => g.status === GradeStatus.SUBMITTED)
        ) {
          throw new ConflictError(
            "Cannot cancel a defense record that already has submitted grades",
          );
        }

        if (
          existing.status === DefenseStatus.COMPLETED &&
          input.status !== DefenseStatus.COMPLETED
        ) {
          throw new ConflictError(
            "Completed defense records cannot be reverted to an earlier status",
          );
        }
      }

      const nextStatus = input.status ?? existing.status;
      const completedAt =
        nextStatus === DefenseStatus.COMPLETED && !existing.completedAt
          ? new Date()
          : existing.completedAt;

      await tx.defenseRecord.update({
        where: { id: input.defenseId },
        data: {
          ...(input.examinerId !== undefined
            ? { examinerId: input.examinerId }
            : {}),
          ...(input.defenseDate !== undefined
            ? { defenseDate: input.defenseDate }
            : {}),
          ...(input.venue !== undefined ? { venue: input.venue } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(completedAt !== null ? { completedAt } : {}),
        },
      });

      await tx.defenseHistory.create({
        data: {
          defenseRecordId: input.defenseId,
          action:
            nextStatus === DefenseStatus.COMPLETED &&
            existing.status !== DefenseStatus.COMPLETED
              ? DefenseHistoryAction.DEFENSE_COMPLETED
              : DefenseHistoryAction.DEFENSE_UPDATED,
          actorId: input.ctx.actorId,
          previousStatus: existing.status,
          newStatus: nextStatus,
          snapshot: {
            examinerId:
              input.examinerId !== undefined
                ? input.examinerId
                : existing.examinerId,
            venue: input.venue !== undefined ? input.venue : existing.venue,
            defenseDate:
              input.defenseDate !== undefined
                ? (input.defenseDate?.toISOString() ?? null)
                : (existing.defenseDate?.toISOString() ?? null),
          },
        },
      });

      await writeAudit(
        tx,
        input.ctx,
        nextStatus === DefenseStatus.COMPLETED &&
        existing.status !== DefenseStatus.COMPLETED
          ? AuditAction.DEFENSE_COMPLETED
          : AuditAction.DEFENSE_RECORD_UPDATED,
        AuditEntityType.DEFENSE_RECORD,
        input.defenseId,
        {
          previousStatus: existing.status,
          newStatus: nextStatus,
        },
      );

      return tx.defenseRecord.findUniqueOrThrow({
        where: { id: input.defenseId },
        include: defenseDetailInclude,
      });
    });
  },

  upsertGrades(
    defenseId: string,
    entries: readonly GradeEntryMutationInput[],
    submit: boolean,
    ctx: DefenseRequestContext,
  ) {
    return prisma.$transaction(async (tx) => {
      const defense = await tx.defenseRecord.findUnique({
        where: { id: defenseId },
        include: {
          group: {
            select: {
              members: {
                where: { leftAt: null },
                select: { studentId: true },
              },
            },
          },
          grades: {
            include: { components: true },
          },
        },
      });

      if (!defense) {
        throw new NotFoundError("Defense record not found");
      }

      if (defense.status === DefenseStatus.CANCELLED) {
        throw new ConflictError("Cannot grade a cancelled defense record");
      }

      const activeStudentIds = new Set(
        defense.group.members.map((m) => m.studentId),
      );
      const existingGradeMap = new Map(
        defense.grades.map((g) => [g.studentId, g] as const),
      );

      for (const entry of entries) {
        if (!activeStudentIds.has(entry.studentId)) {
          throw new BadRequestError(
            "Student is not an active member of this project group",
          );
        }

        const existingGrade = existingGradeMap.get(entry.studentId);

        if (existingGrade?.status === GradeStatus.SUBMITTED) {
          throw new ConflictError(
            "Submitted examiner grades are locked and cannot be edited directly",
          );
        }

        if (
          existingGrade &&
          entry.expectedVersion !== undefined &&
          existingGrade.gradeVersion !== entry.expectedVersion
        ) {
          throw new ConflictError(
            "Grade record was modified by another request. Refresh and try again",
          );
        }

        const scoreByComponent: Partial<
          Record<GradeComponentType, number | null>
        > = {};
        if (entry.documentationMark !== undefined) {
          scoreByComponent[GradeComponentType.DOCUMENTATION] =
            entry.documentationMark === null
              ? null
              : roundScore(entry.documentationMark);
        }
        if (entry.implementationMark !== undefined) {
          scoreByComponent[GradeComponentType.IMPLEMENTATION] =
            entry.implementationMark === null
              ? null
              : roundScore(entry.implementationMark);
        }
        if (entry.proposalMark !== undefined) {
          scoreByComponent[GradeComponentType.PROPOSAL] =
            entry.proposalMark === null ? null : roundScore(entry.proposalMark);
        }
        if (entry.individualMark !== undefined) {
          scoreByComponent[GradeComponentType.INDIVIDUAL] =
            entry.individualMark === null
              ? null
              : roundScore(entry.individualMark);
        }

        const nextStatus = submit ? GradeStatus.SUBMITTED : GradeStatus.DRAFT;
        const now = new Date();

        let gradeId: string;
        let nextVersion: number;

        if (!existingGrade) {
          const created = await tx.grade.create({
            data: {
              defenseRecordId: defenseId,
              academicCycleId: defense.academicCycleId,
              groupId: defense.groupId,
              studentId: entry.studentId,
              examinerId: ctx.actorId,
              status: nextStatus,
              gradeVersion: 1,
              comments: entry.comments ?? null,
              submittedAt: submit ? now : null,
            },
          });
          gradeId = created.id;
          nextVersion = 1;

          for (const comp of ALL_COMPONENT_TYPES) {
            const scoreVal = scoreByComponent[comp] ?? null;
            const compComment = entry.componentComments?.[comp] ?? null;
            await tx.gradeComponent.create({
              data: {
                gradeId,
                component: comp,
                maxScore: GRADE_COMPONENT_MAXIMA[comp],
                score: scoreVal,
                comments: compComment,
                evaluatorId: ctx.actorId,
                evaluatedAt: now,
              },
            });
          }
        } else {
          const updatedCount = await tx.grade.updateMany({
            where: {
              id: existingGrade.id,
              gradeVersion: existingGrade.gradeVersion,
              status: GradeStatus.DRAFT,
            },
            data: {
              examinerId: ctx.actorId,
              status: nextStatus,
              gradeVersion: { increment: 1 },
              ...(entry.comments !== undefined
                ? { comments: entry.comments }
                : {}),
              ...(submit ? { submittedAt: now } : {}),
            },
          });

          if (updatedCount.count === 0) {
            throw new ConflictError(
              "Grade record changed concurrently. Please reload and retry",
            );
          }

          gradeId = existingGrade.id;
          nextVersion = existingGrade.gradeVersion + 1;

          for (const comp of ALL_COMPONENT_TYPES) {
            const hasScoreUpdate = comp in scoreByComponent;
            const hasCommentUpdate =
              entry.componentComments !== undefined &&
              comp in entry.componentComments;
            const scoreVal = scoreByComponent[comp];
            const commentVal = entry.componentComments?.[comp];

            await tx.gradeComponent.upsert({
              where: {
                gradeId_component: {
                  gradeId,
                  component: comp,
                },
              },
              create: {
                gradeId,
                component: comp,
                maxScore: GRADE_COMPONENT_MAXIMA[comp],
                score: scoreVal ?? null,
                comments: commentVal ?? null,
                evaluatorId: ctx.actorId,
                evaluatedAt: now,
              },
              update: {
                ...(hasScoreUpdate ? { score: scoreVal ?? null } : {}),
                ...(hasCommentUpdate ? { comments: commentVal ?? null } : {}),
                evaluatorId: ctx.actorId,
                evaluatedAt: now,
              },
            });
          }
        }

        const persistedComponents = await tx.gradeComponent.findMany({
          where: { gradeId },
          select: { component: true, score: true },
        });

        const snapshotScores: Record<string, number | null> = {};
        for (const item of persistedComponents) {
          snapshotScores[item.component] =
            item.score === null ? null : Number(item.score);
        }

        await tx.defenseHistory.create({
          data: {
            defenseRecordId: defenseId,
            gradeId,
            action: submit
              ? DefenseHistoryAction.GRADE_SUBMITTED
              : DefenseHistoryAction.GRADE_DRAFT_SAVED,
            actorId: ctx.actorId,
            previousStatus: existingGrade?.status ?? null,
            newStatus: nextStatus,
            snapshot: {
              studentId: entry.studentId,
              gradeVersion: nextVersion,
              scores: snapshotScores,
            },
          },
        });

        await writeAudit(
          tx,
          ctx,
          submit
            ? AuditAction.DEFENSE_GRADE_SUBMITTED
            : AuditAction.DEFENSE_GRADE_DRAFT_SAVED,
          AuditEntityType.GRADE,
          gradeId,
          {
            defenseRecordId: defenseId,
            studentId: entry.studentId,
            gradeVersion: nextVersion,
            scores: snapshotScores,
          },
        );
      }

      const refreshedGrades = await tx.grade.findMany({
        where: { defenseRecordId: defenseId },
        select: { studentId: true, status: true },
      });

      const allMembersSubmitted =
        activeStudentIds.size > 0 &&
        [...activeStudentIds].every((sid) =>
          refreshedGrades.some(
            (g) => g.studentId === sid && g.status === GradeStatus.SUBMITTED,
          ),
        );

      if (allMembersSubmitted && defense.status !== DefenseStatus.COMPLETED) {
        await tx.defenseRecord.update({
          where: { id: defenseId },
          data: {
            status: DefenseStatus.COMPLETED,
            completedAt: new Date(),
            ...(defense.examinerId === null ? { examinerId: ctx.actorId } : {}),
          },
        });

        await tx.defenseHistory.create({
          data: {
            defenseRecordId: defenseId,
            action: DefenseHistoryAction.DEFENSE_COMPLETED,
            actorId: ctx.actorId,
            previousStatus: defense.status,
            newStatus: DefenseStatus.COMPLETED,
            snapshot: {
              submittedStudents: refreshedGrades.length,
            },
          },
        });

        await writeAudit(
          tx,
          ctx,
          AuditAction.DEFENSE_COMPLETED,
          AuditEntityType.DEFENSE_RECORD,
          defenseId,
          {
            previousStatus: defense.status,
            newStatus: DefenseStatus.COMPLETED,
          },
        );
      } else if (defense.status === DefenseStatus.SCHEDULED) {
        await tx.defenseRecord.update({
          where: { id: defenseId },
          data: {
            status: DefenseStatus.IN_PROGRESS,
            ...(defense.examinerId === null ? { examinerId: ctx.actorId } : {}),
          },
        });
      }

      return tx.defenseRecord.findUniqueOrThrow({
        where: { id: defenseId },
        include: defenseDetailInclude,
      });
    });
  },
};
