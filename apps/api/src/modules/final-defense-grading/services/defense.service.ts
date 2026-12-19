import { UserRole } from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  emitDomainEvent,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import {
  defenseMutationRepository,
  defenseQueryRepository,
} from "../repository/index.js";
import type {
  CreateDefenseInput,
  ListDefensesQuery,
  ListEligibleGroupsQuery,
  SaveDraftGradesInput,
  SubmitDefenseGradesInput,
  UpdateDefenseInput,
} from "../schemas/index.js";
import type {
  DefenseDetailDto,
  DefenseHistoryDto,
  DefenseRequestContext,
  DefenseSummaryDto,
  EligibleDefenseGroupDto,
  ExaminerOptionDto,
  PaginatedDefenseResult,
} from "../types/index.js";
import {
  toDefenseDetailDto,
  toDefenseHistoryDto,
  toDefenseSummaryDto,
  toEligibleGroupDto,
} from "./defense.mapper.js";

async function resolveValidExaminerId(examinerId: string): Promise<string> {
  const examiner = await defenseQueryRepository.findExaminerUserById(examinerId);
  if (!examiner || !examiner.isActive) {
    throw new NotFoundError("Assigned examiner account was not found or is inactive");
  }
  if (examiner.role !== UserRole.EXAMINER_COMMITTEE) {
    throw new BadRequestError(
      "Assigned examiner must hold the EXAMINER_COMMITTEE role",
    );
  }
  return examiner.id;
}

export const defenseService = {
  async listEligibleGroups(
    query: ListEligibleGroupsQuery,
  ): Promise<PaginatedDefenseResult<EligibleDefenseGroupDto>> {
    const { items, total } =
      await defenseQueryRepository.listEligibleGroups(query);
    const proposals = await defenseQueryRepository.findProposalsForGroups(
      items.map((g) => g.id),
    );

    const proposalStatusByGroup = new Map<string, string>();
    for (const p of proposals) {
      if (p.groupId && !proposalStatusByGroup.has(p.groupId)) {
        proposalStatusByGroup.set(p.groupId, p.status);
      }
    }

    return {
      items: items.map((g) =>
        toEligibleGroupDto(g, proposalStatusByGroup.get(g.id) ?? null),
      ),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  listExaminers(): Promise<ExaminerOptionDto[]> {
    return defenseQueryRepository.listExaminerUsers();
  },

  async listDefenses(
    query: ListDefensesQuery,
  ): Promise<PaginatedDefenseResult<DefenseSummaryDto>> {
    const { items, total } = await defenseQueryRepository.listDefenses(query);
    return {
      items: items.map(toDefenseSummaryDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async createDefense(
    input: CreateDefenseInput,
    ctx: DefenseRequestContext,
  ): Promise<DefenseDetailDto> {
    const group = await defenseQueryRepository.findGroupForDefenseCreation(
      input.groupId,
    );

    if (!group || !group.isActive) {
      throw new NotFoundError("Active project group not found");
    }

    const approvedTitleId =
      group.titleRounds[0]?.decision?.selectedTitleId ?? null;
    if (!approvedTitleId) {
      throw new BadRequestError(
        "Group must have an approved project title before scheduling final defense",
      );
    }

    if (group.defenseRecords.length > 0) {
      throw new ConflictError(
        "This group already has an active final defense record",
      );
    }

    let resolvedExaminerId: string | null = null;
    if (input.examinerId !== undefined) {
      resolvedExaminerId = await resolveValidExaminerId(input.examinerId);
    } else if (ctx.actorRole === UserRole.EXAMINER_COMMITTEE) {
      resolvedExaminerId = ctx.actorId;
    }

    const defenseDate =
      input.defenseDate !== undefined ? new Date(input.defenseDate) : undefined;

    const created = await defenseMutationRepository.createDefense({
      groupId: group.id,
      academicCycleId: group.academicCycleId,
      approvedTitleId,
      examinerId: resolvedExaminerId,
      ...(defenseDate !== undefined ? { defenseDate } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      studentIds: group.members.map((m) => m.studentId),
      ctx,
    });

    emitDomainEvent("defense:scheduled", {
      defenseId: created.id,
      groupId: group.id,
      examinerId: resolvedExaminerId,
      defenseDate: defenseDate ? defenseDate.toISOString().slice(0, 10) : null,
    });

    const proposal = await defenseQueryRepository.findLatestProposalForGroup(
      group.id,
    );
    return toDefenseDetailDto(created, proposal);
  },

  async getDefenseById(defenseId: string): Promise<DefenseDetailDto> {
    const record = await defenseQueryRepository.findDefenseById(defenseId);
    if (!record) {
      throw new NotFoundError("Defense record not found");
    }
    const proposal = await defenseQueryRepository.findLatestProposalForGroup(
      record.groupId,
    );
    return toDefenseDetailDto(record, proposal);
  },

  async updateDefense(
    defenseId: string,
    input: UpdateDefenseInput,
    ctx: DefenseRequestContext,
  ): Promise<DefenseDetailDto> {
    let resolvedExaminerId: string | null | undefined = input.examinerId;
    if (typeof input.examinerId === "string") {
      resolvedExaminerId = await resolveValidExaminerId(input.examinerId);
    }

    const defenseDate =
      input.defenseDate === undefined
        ? undefined
        : input.defenseDate === null
          ? null
          : new Date(input.defenseDate);

    const updated = await defenseMutationRepository.updateDefense({
      defenseId,
      ...(resolvedExaminerId !== undefined
        ? { examinerId: resolvedExaminerId }
        : {}),
      ...(defenseDate !== undefined ? { defenseDate } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ctx,
    });

    const proposal = await defenseQueryRepository.findLatestProposalForGroup(
      updated.groupId,
    );
    return toDefenseDetailDto(updated, proposal);
  },

  async saveDraftGrades(
    defenseId: string,
    input: SaveDraftGradesInput,
    ctx: DefenseRequestContext,
  ): Promise<DefenseDetailDto> {
    const updated = await defenseMutationRepository.upsertGrades(
      defenseId,
      input.grades,
      false,
      ctx,
    );
    const proposal = await defenseQueryRepository.findLatestProposalForGroup(
      updated.groupId,
    );
    return toDefenseDetailDto(updated, proposal);
  },

  async submitGrades(
    defenseId: string,
    input: SubmitDefenseGradesInput,
    ctx: DefenseRequestContext,
  ): Promise<DefenseDetailDto> {
    const updated = await defenseMutationRepository.upsertGrades(
      defenseId,
      input.grades,
      true,
      ctx,
    );
    emitDomainEvent("defense:completed", {
      defenseId: updated.id,
      groupId: updated.groupId,
    });

    const proposal = await defenseQueryRepository.findLatestProposalForGroup(
      updated.groupId,
    );
    return toDefenseDetailDto(updated, proposal);
  },

  async getDefenseHistory(defenseId: string): Promise<DefenseHistoryDto[]> {
    const existing = await defenseQueryRepository.findDefenseById(defenseId);
    if (!existing) {
      throw new NotFoundError("Defense record not found");
    }
    const entries = await defenseQueryRepository.findDefenseHistory(defenseId);
    return entries.map(toDefenseHistoryDto);
  },

  async getDefenseSrsFile(defenseId: string): Promise<{
    absolutePath: string;
    downloadName: string;
    mimeType: string;
  }> {
    const record = await defenseQueryRepository.findDefenseSrsDocument(defenseId);
    if (!record) {
      throw new NotFoundError("Defense record not found");
    }
    const version = record.group.documents[0]?.currentVersion;
    if (!version) {
      throw new NotFoundError("No SRS document has been uploaded for this group");
    }
    return {
      absolutePath: resolveSafeUploadPath(version.filePath),
      downloadName: sanitizeDownloadFilename(version.fileName),
      mimeType: version.mimeType,
    };
  },
};
