import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { advisorEvaluationService } from '../services/advisor-evaluation.service';
import type {
  AdvisorEvaluationStatus,
  SaveAdvisorEvaluationDraftInput,
} from '../types/advisor-evaluation.types';

export const advisorEvaluationKeys = {
  all: ['advisor-evaluations'] as const,
  list: (params?: {
    academicCycleId?: string;
    status?: AdvisorEvaluationStatus;
    groupId?: string;
    page?: number;
    limit?: number;
  }) => [...advisorEvaluationKeys.all, 'list', params] as const,
  detail: (groupId: string) => [...advisorEvaluationKeys.all, 'detail', groupId] as const,
  history: (groupId: string, page: number) =>
    [...advisorEvaluationKeys.all, 'history', groupId, page] as const,
};

export function useAdvisorEvaluations(params?: {
  academicCycleId?: string;
  status?: AdvisorEvaluationStatus;
  groupId?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: advisorEvaluationKeys.list(params),
    queryFn: () => advisorEvaluationService.list(params),
  });
}

export function useAdvisorEvaluationDetail(groupId: string | null) {
  return useQuery({
    queryKey: advisorEvaluationKeys.detail(groupId ?? ''),
    queryFn: () => advisorEvaluationService.getByGroup(groupId!),
    enabled: Boolean(groupId),
  });
}

export function useAdvisorEvaluationHistory(groupId: string | null, page = 1) {
  return useQuery({
    queryKey: advisorEvaluationKeys.history(groupId ?? '', page),
    queryFn: () => advisorEvaluationService.getHistory(groupId!, page),
    enabled: Boolean(groupId),
  });
}

export function useSaveAdvisorEvaluationDraft(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveAdvisorEvaluationDraftInput) =>
      advisorEvaluationService.saveDraft(groupId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: advisorEvaluationKeys.all });
    },
  });
}

export function useSubmitAdvisorEvaluation(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (expectedVersion: number) =>
      advisorEvaluationService.submit(groupId, expectedVersion),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: advisorEvaluationKeys.all });
    },
  });
}

export function useApproveAdvisorEvaluation(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (expectedVersion: number) =>
      advisorEvaluationService.approve(groupId, expectedVersion),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: advisorEvaluationKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['results'] });
    },
  });
}

export function useReturnAdvisorEvaluation(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ expectedVersion, reason }: { expectedVersion: number; reason: string }) =>
      advisorEvaluationService.returnForCorrection(groupId, expectedVersion, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: advisorEvaluationKeys.all });
    },
  });
}
