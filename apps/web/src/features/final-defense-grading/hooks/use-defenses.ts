"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse } from "@/shared/types";
import { notify } from "@/shared/utils";
import { defenseService } from "../services";
import type {
  CreateDefensePayload,
  DraftGradeEntryPayload,
  ListDefensesParams,
  ListEligibleGroupsParams,
  SubmitGradeEntryPayload,
  UpdateDefensePayload,
} from "../types";

export interface DefenseCycleOption {
  readonly id: string;
  readonly name: string;
}

export const DEFENSE_QUERY_KEYS = {
  ALL: ["defenses"] as const,
  LIST: (params: ListDefensesParams) => ["defenses", "list", params] as const,
  ELIGIBLE_GROUPS: (params: ListEligibleGroupsParams) =>
    ["defenses", "eligible-groups", params] as const,
  EXAMINERS: ["defenses", "examiners"] as const,
  CYCLES: ["defenses", "academic-cycles"] as const,
  DETAIL: (defenseId: string) => ["defenses", "detail", defenseId] as const,
};

export function useDefenseAcademicCycles() {
  return useQuery({
    queryKey: DEFENSE_QUERY_KEYS.CYCLES,
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<DefenseCycleOption[]>>(
        API_ENDPOINTS.REPORTING.ACADEMIC_CYCLES,
      );
      return res.data.data ?? [];
    },
  });
}

export function useDefenses(params: ListDefensesParams) {
  return useQuery({
    queryKey: DEFENSE_QUERY_KEYS.LIST(params),
    queryFn: () => defenseService.listDefenses(params),
  });
}

export function useEligibleDefenseGroups(
  params: ListEligibleGroupsParams,
  enabled = true,
) {
  return useQuery({
    queryKey: DEFENSE_QUERY_KEYS.ELIGIBLE_GROUPS(params),
    queryFn: () => defenseService.listEligibleGroups(params),
    enabled,
  });
}

export function useDefenseExaminers(enabled = true) {
  return useQuery({
    queryKey: DEFENSE_QUERY_KEYS.EXAMINERS,
    queryFn: () => defenseService.listExaminers(),
    enabled,
  });
}

export function useDefenseDetail(defenseId: string | null) {
  return useQuery({
    queryKey: DEFENSE_QUERY_KEYS.DETAIL(defenseId ?? ""),
    queryFn: () => defenseService.getDefenseById(defenseId!),
    enabled: Boolean(defenseId),
  });
}

export function useCreateDefense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDefensePayload) =>
      defenseService.createDefense(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEFENSE_QUERY_KEYS.ALL });
      notify.success("Final defense record created");
    },
  });
}

export function useUpdateDefense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      defenseId,
      payload,
    }: {
      defenseId: string;
      payload: UpdateDefensePayload;
    }) => defenseService.updateDefense(defenseId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEFENSE_QUERY_KEYS.ALL });
      notify.success("Defense details updated");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useSaveDraftGrades() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      defenseId,
      grades,
    }: {
      defenseId: string;
      grades: readonly DraftGradeEntryPayload[];
    }) => defenseService.saveDraftGrades(defenseId, grades),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEFENSE_QUERY_KEYS.ALL });
      notify.success("Draft grades saved");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useSubmitDefenseGrades() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      defenseId,
      grades,
    }: {
      defenseId: string;
      grades: readonly SubmitGradeEntryPayload[];
    }) => defenseService.submitGrades(defenseId, grades),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEFENSE_QUERY_KEYS.ALL });
      notify.success("Examiner grades submitted and locked");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}
