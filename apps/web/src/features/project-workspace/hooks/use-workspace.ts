"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "@/shared/utils";
import { workspaceService } from "../services";
import type {
  DocumentType,
  ListWorkspacesQuery,
  RegisterRepoParams,
  UpdateDocumentStatusParams,
  UploadDocumentParams,
} from "../types";

export const WORKSPACE_QUERY_KEYS = {
  ALL: ["workspace"] as const,
  MY_GROUP: () => ["workspace", "my-group"] as const,
  LIST: (query?: ListWorkspacesQuery) =>
    ["workspace", "list", query ?? {}] as const,
  GROUP: (groupId: string) => ["workspace", "group", groupId] as const,
  HISTORY: (groupId: string, type: DocumentType) =>
    ["workspace", "history", groupId, type] as const,
};

export function useMyWorkspace(enabled = true) {
  return useQuery({
    queryKey: WORKSPACE_QUERY_KEYS.MY_GROUP(),
    queryFn: () => workspaceService.getMyWorkspace(),
    enabled,
  });
}

export function useWorkspaces(query?: ListWorkspacesQuery, enabled = true) {
  return useQuery({
    queryKey: WORKSPACE_QUERY_KEYS.LIST(query),
    queryFn: () => workspaceService.listWorkspaces(query),
    enabled,
  });
}

export function useGroupWorkspace(groupId: string | null, enabled = true) {
  return useQuery({
    queryKey: WORKSPACE_QUERY_KEYS.GROUP(groupId ?? ""),
    queryFn: () => workspaceService.getGroupWorkspace(groupId!),
    enabled: Boolean(groupId) && enabled,
  });
}

export function useDocumentHistory(
  groupId: string | null,
  type: DocumentType = "SRS",
  enabled = true,
) {
  return useQuery({
    queryKey: WORKSPACE_QUERY_KEYS.HISTORY(groupId ?? "", type),
    queryFn: () => workspaceService.getDocumentHistory(groupId!, type),
    enabled: Boolean(groupId) && enabled,
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: UploadDocumentParams) =>
      workspaceService.uploadDocument(params),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.ALL,
      });
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useReplaceDraftDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: UploadDocumentParams) =>
      workspaceService.replaceDraftDocument(params),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.ALL,
      });
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useSubmitDraftDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      type,
    }: {
      groupId: string;
      type: DocumentType;
    }) => workspaceService.submitDraftDocument(groupId, type),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.ALL,
      });
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useDeleteDraftDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      type,
    }: {
      groupId: string;
      type: DocumentType;
    }) => workspaceService.deleteDraftDocument(groupId, type),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.ALL,
      });
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}

export function useUpdateDocumentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: UpdateDocumentStatusParams) =>
      workspaceService.updateDocumentStatus(params),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.ALL,
      });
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
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: WORKSPACE_QUERY_KEYS.ALL,
      });
      notify.success("GitHub repository link saved.");
    },
    onError: (err) => {
      notify.error(err);
    },
  });
}
