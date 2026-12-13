"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "@/shared/utils";
import { workspaceService } from "../services";
import type { RegisterRepoParams, UploadDocumentParams } from "../types";

export const WORKSPACE_QUERY_KEYS = {
  ALL: ["workspace"] as const,
  GROUP: (groupId: string) => ["workspace", "group", groupId] as const,
};

export function useGroupWorkspace(groupId: string | null) {
  return useQuery({
    queryKey: WORKSPACE_QUERY_KEYS.GROUP(groupId ?? ""),
    queryFn: () => workspaceService.getGroupWorkspace(groupId!),
    enabled: Boolean(groupId),
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: UploadDocumentParams) =>
      workspaceService.uploadDocument(params),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.GROUP(variables.groupId),
      });
      notify.success("Document version uploaded successfully");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useRegisterRepository() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: RegisterRepoParams) =>
      workspaceService.registerRepository(params),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.GROUP(variables.groupId),
      });
      notify.success("GitHub repository registered successfully");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}
