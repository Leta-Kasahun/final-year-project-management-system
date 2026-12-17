"use client";

import { useQuery } from "@tanstack/react-query";
import { resultKeys } from "../constants/result-query-keys";
import { resultService } from "../services/result.service";
import type { ResultFilters, ResultPaginationParams } from "../types/result.types";
import type { ResultActorScope } from "../utils/result-permissions";

export function useResults(actor: ResultActorScope, filters: ResultFilters, enabled = true) {
  return useQuery({
    queryKey: resultKeys.list(actor, filters),
    queryFn: ({ signal }) => resultService.getResults(filters, signal),
    enabled,
    retry: false,
  });
}

export function useResultCycles(actor: ResultActorScope, academicCycleId?: string, enabled = true) {
  return useQuery({
    queryKey: resultKeys.cycles(actor, academicCycleId),
    queryFn: ({ signal }) => resultService.getCycles(academicCycleId, signal),
    enabled,
    retry: false,
  });
}

export function useMyPublishedResults(
  actor: ResultActorScope,
  params: ResultPaginationParams,
  enabled = true,
) {
  return useQuery({
    queryKey: resultKeys.studentList(actor, params),
    queryFn: ({ signal }) => resultService.getMyPublishedResults(params, signal),
    enabled,
    retry: false,
  });
}

export function useResultDetails(actor: ResultActorScope, id: string) {
  return useQuery({
    queryKey: resultKeys.detail(actor, id),
    queryFn: ({ signal }) => resultService.getResultById(id, signal),
    staleTime: 0,
    retry: false,
  });
}

export function useResultHistory(actor: ResultActorScope, id: string, params: ResultPaginationParams) {
  return useQuery({
    queryKey: resultKeys.historyPage(actor, id, params),
    queryFn: ({ signal }) => resultService.getResultHistory(id, params, signal),
    staleTime: 0,
    retry: false,
  });
}
