"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "@/shared/utils";
import { titleService } from "../services";
import type {
  ListTitleRoundsParams,
  SaveTitleDraftPayload,
  SubmitTitleDecisionPayload,
  TitleMonitoringParams,
} from "../types";

export const TITLE_QUERY_KEYS = {
  ALL: ["titles"] as const,
  MY_GROUP: (groupId?: string) => ["titles", "my-group", groupId ?? "default"] as const,
  ROUNDS: (params: ListTitleRoundsParams) => ["titles", "rounds", params] as const,
  ROUND_DETAIL: (roundId: string) => ["titles", "round", roundId] as const,
  MONITORING: (params: TitleMonitoringParams) =>
    ["titles", "monitoring", params] as const,
  APPROVED_BY_GROUP: (groupId: string) =>
    ["titles", "approved", groupId] as const,
};

export function useMyGroupTitles(groupId?: string) {
  return useQuery({
    queryKey: TITLE_QUERY_KEYS.MY_GROUP(groupId),
    queryFn: () => titleService.getMyGroupTitles(groupId),
  });
}

export function useTitleRounds(params: ListTitleRoundsParams) {
  return useQuery({
    queryKey: TITLE_QUERY_KEYS.ROUNDS(params),
    queryFn: () => titleService.listRounds(params),
  });
}

export function useTitleRoundDetail(roundId: string | null) {
  return useQuery({
    queryKey: TITLE_QUERY_KEYS.ROUND_DETAIL(roundId ?? ""),
    queryFn: () => titleService.getRoundById(roundId!),
    enabled: Boolean(roundId),
  });
}

export function useTitleMonitoring(params: TitleMonitoringParams) {
  return useQuery({
    queryKey: TITLE_QUERY_KEYS.MONITORING(params),
    queryFn: () => titleService.listMonitoring(params),
  });
}

export function useApprovedGroupTitle(groupId: string | null) {
  return useQuery({
    queryKey: TITLE_QUERY_KEYS.APPROVED_BY_GROUP(groupId ?? ""),
    queryFn: () => titleService.getApprovedTitle(groupId!),
    enabled: Boolean(groupId),
  });
}

export function useSaveTitleDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      input: SaveTitleDraftPayload & { silent?: boolean },
    ) => {
      const { silent: _silent, ...payload } = input;
      void _silent;
      return titleService.saveDraft(payload);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: TITLE_QUERY_KEYS.ALL });
      if (!variables.silent) {
        notify.success("Title draft saved");
      }
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useUploadTitleSlotPdf() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      roundId,
      slotIndex,
      file,
    }: {
      roundId: string;
      slotIndex: number;
      file: File;
    }) => titleService.uploadSlotPdf(roundId, slotIndex, file),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: TITLE_QUERY_KEYS.ALL });
      notify.success(`PDF uploaded for Title Option ${variables.slotIndex}`);
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useSubmitTitleRound() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roundId: string) => titleService.submitRound(roundId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TITLE_QUERY_KEYS.ALL });
      notify.success("Title round submitted for Examiner Committee review");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useStartTitleReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roundId: string) => titleService.startReview(roundId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TITLE_QUERY_KEYS.ALL });
      notify.success("Round marked as under review");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useRecordTitleDecision() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      roundId,
      payload,
    }: {
      roundId: string;
      payload: SubmitTitleDecisionPayload;
    }) => titleService.recordDecision(roundId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: TITLE_QUERY_KEYS.ALL });
      notify.success(
        variables.payload.decisionType === "APPROVED"
          ? "Project title approved"
          : "All three titles rejected with feedback",
      );
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}
