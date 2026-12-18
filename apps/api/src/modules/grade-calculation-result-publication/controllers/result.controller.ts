import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../../../shared/exceptions/index.js";
import type { IResultRepository } from "../repository/result.repository.interface.js";
import {
  ingestResultsBodySchema,
  listResultCyclesQuerySchema,
  listResultsQuerySchema,
  publishBatchBodySchema,
  resultHistoryQuerySchema,
  resultIdParamsSchema,
  studentResultsQuerySchema,
} from "../schemas/result-request.schema.js";
import { getResolvedAcademicCycles } from "../services/academic-cycle-resolution.service.js";
import type { ResultActorContext, SystemRole } from "../services/result-authorization.js";
import { finalizeResult } from "../services/result-finalization.service.js";
import { updateDraftIndividualMark } from "../services/result-individual-mark.service.js";
import { ingestEligibleDefenseResults } from "../services/result-ingestion.service.js";
import {
  publishBatchResults,
  publishResult,
} from "../services/result-publication.service.js";
import {
  getMyPublishedResults,
  getResultById,
  getResultHistory,
  listResults,
} from "../services/result-query.service.js";
import { validateFinalizationReadiness } from "../services/result-validation.service.js";
import type {
  IngestResultsInput,
  PublishBatchRequest,
  ResultFilterOptions,
} from "../types/result.types.js";

const DEV_EXAMINER_MAPPINGS: Record<
  string,
  { mockExaminerId: string; assignedDefenseIds: readonly string[] }
> = {
  examiner1: {
    mockExaminerId: "exm-001",
    assignedDefenseIds: ["def-001", "def-002"],
  },
  examiner2: {
    mockExaminerId: "exm-002",
    assignedDefenseIds: ["def-003", "def-004"],
  },
};

function buildActorContext(
  req: Request,
  isMockMode: boolean,
): ResultActorContext {
  if (!req.user) {
    throw new UnauthorizedError("Authentication required");
  }

  const role = req.user.role as SystemRole;
  if (isMockMode && role === "EXAMINER_COMMITTEE") {
    const mapping = DEV_EXAMINER_MAPPINGS[req.user.username];
    if (mapping) {
      return {
        userId: mapping.mockExaminerId,
        role,
        assignedDefenseIds: mapping.assignedDefenseIds,
      };
    }
    return {
      userId: req.user.id,
      role,
      assignedDefenseIds: [],
    };
  }

  return {
    userId: req.user.id,
    role,
  };
}

function setResponseHeaders(res: Response, isMockMode: boolean) {
  res.setHeader("Cache-Control", "no-store");
  if (isMockMode) {
    res.setHeader("X-Module10-Mode", "mock");
  }
}

export function createResultController(
  repo: IResultRepository,
  options: { isMockMode?: boolean } = {},
) {
  const isMockMode = options.isMockMode ?? false;

  return {
    listResults: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const query = listResultsQuerySchema.parse(req.query);
        const filters: ResultFilterOptions = {
          page: query.page,
          limit: query.limit,
          ...(query.search !== undefined ? { search: query.search } : {}),
          ...(query.status !== undefined ? { status: query.status } : {}),
          ...(query.academicCycleId !== undefined
            ? { academicCycleId: query.academicCycleId }
            : {}),
          ...(query.useActiveCycle ? { useActiveCycle: true } : {}),
          ...(query.groupId !== undefined ? { groupId: query.groupId } : {}),
        };

        const data = await listResults(filters, actor, repo);
        setResponseHeaders(res, isMockMode);
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    listCycles: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const query = listResultCyclesQuerySchema.parse(req.query);
        const data = await getResolvedAcademicCycles(
          {
            ...(query.academicCycleId !== undefined
              ? { explicitAcademicCycleId: query.academicCycleId }
              : {}),
          },
          actor,
          repo,
        );
        setResponseHeaders(res, isMockMode);
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    getResultById: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const { resultId } = resultIdParamsSchema.parse(req.params);
        const data = await getResultById(resultId, actor, repo);
        setResponseHeaders(res, isMockMode);
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    validateResult: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const { resultId } = resultIdParamsSchema.parse(req.params);
        const data = await validateFinalizationReadiness(resultId, actor, repo);
        setResponseHeaders(res, isMockMode);
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },

    updateIndividualMark: async (
      req: Request,
      res: Response,
      next: NextFunction,
    ) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const { resultId } = resultIdParamsSchema.parse(req.params);
        const { individualMark, expectedVersion } = req.body as {
          individualMark: number;
          expectedVersion: number;
        };

        const data = await updateDraftIndividualMark(
          { resultId, expectedVersion, individualMark },
          actor,
          repo,
        );
        setResponseHeaders(res, isMockMode);
        res.status(200).json({
          success: true,
          message: "Individual mark updated successfully.",
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    finalizeResult: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const { resultId } = resultIdParamsSchema.parse(req.params);
        const { expectedVersion } = req.body as { expectedVersion: number };

        const data = await finalizeResult(
          { resultId, expectedVersion },
          actor,
          repo,
        );
        setResponseHeaders(res, isMockMode);
        res.status(200).json({
          success: true,
          message: "Result finalized successfully.",
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    publishResult: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const { resultId } = resultIdParamsSchema.parse(req.params);
        const { expectedVersion } = req.body as { expectedVersion: number };

        const data = await publishResult(
          { resultId, expectedVersion },
          actor,
          repo,
        );
        setResponseHeaders(res, isMockMode);
        res.status(200).json({
          success: true,
          message: "Result published successfully.",
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    publishBatch: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const body = publishBatchBodySchema.parse(req.body);
        const input: PublishBatchRequest = {
          ...(body.defenseRecordId !== undefined
            ? { defenseRecordId: body.defenseRecordId }
            : {}),
          ...(body.groupId !== undefined ? { groupId: body.groupId } : {}),
          items: body.items,
        };

        const data = await publishBatchResults(input, actor, repo);
        setResponseHeaders(res, isMockMode);
        res.status(200).json({
          success: true,
          message: "Batch result publication completed.",
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    getResultHistory: async (
      req: Request,
      res: Response,
      next: NextFunction,
    ) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const { resultId } = resultIdParamsSchema.parse(req.params);
        const { page, limit } = resultHistoryQuerySchema.parse(req.query);
        const allHistory = await getResultHistory(resultId, actor, repo);
        const total = allHistory.length;
        const start = (page - 1) * limit;
        const items = allHistory.slice(start, start + limit);

        setResponseHeaders(res, isMockMode);
        res.status(200).json({
          success: true,
          data: {
            items,
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit)),
          },
        });
      } catch (err) {
        next(err);
      }
    },

    ingestResults: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const body = ingestResultsBodySchema.parse(req.body);
        const input: IngestResultsInput = {
          ...(body.academicCycleId !== undefined
            ? { academicCycleId: body.academicCycleId }
            : {}),
          ...(body.groupId !== undefined ? { groupId: body.groupId } : {}),
          ...(body.defenseRecordId !== undefined
            ? { defenseRecordId: body.defenseRecordId }
            : {}),
        };

        const data = await ingestEligibleDefenseResults(input, actor, repo);
        setResponseHeaders(res, isMockMode);
        res.status(200).json({
          success: true,
          message: "Defense result ingestion completed.",
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    getMyPublishedResults: async (
      req: Request,
      res: Response,
      next: NextFunction,
    ) => {
      try {
        const actor = buildActorContext(req, isMockMode);
        const { page, limit } = studentResultsQuerySchema.parse(req.query);
        const data = await getMyPublishedResults(actor, { page, limit }, repo);
        setResponseHeaders(res, isMockMode);
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },
  };
}
