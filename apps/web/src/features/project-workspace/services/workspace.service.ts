import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse, PaginatedResponse } from "@/shared/types";
import type {
  DocumentHistoryEvent,
  DocumentType,
  GroupWorkspaceResponse,
  ListWorkspacesQuery,
  ProjectDocumentItem,
  RegisterRepoParams,
  RepositoryReferenceItem,
  UpdateDocumentStatusParams,
  UploadDocumentParams,
  WorkspaceListItem,
} from "../types";

export const workspaceService = {
  async getMyWorkspace(): Promise<GroupWorkspaceResponse> {
    const res = await apiClient.get<ApiResponse<GroupWorkspaceResponse>>(
      API_ENDPOINTS.WORKSPACE.MY_GROUP,
    );
    return res.data.data!;
  },

  async listWorkspaces(
    query?: ListWorkspacesQuery,
  ): Promise<PaginatedResponse<WorkspaceListItem>> {
    const res = await apiClient.get<PaginatedResponse<WorkspaceListItem>>(
      API_ENDPOINTS.WORKSPACE.GROUPS,
      { params: query },
    );
    return res.data;
  },

  async getGroupWorkspace(groupId: string): Promise<GroupWorkspaceResponse> {
    const res = await apiClient.get<ApiResponse<GroupWorkspaceResponse>>(
      API_ENDPOINTS.WORKSPACE.GROUP(groupId),
    );
    return res.data.data!;
  },

  async uploadDocument(
    params: UploadDocumentParams,
  ): Promise<ProjectDocumentItem> {
    const formData = new FormData();
    formData.append("file", params.file);
    if (params.note) formData.append("note", params.note);
    if (params.submitMode) formData.append("submitMode", params.submitMode);
    const res = await apiClient.post<
      ApiResponse<{ document: ProjectDocumentItem }>
    >(
      API_ENDPOINTS.WORKSPACE.UPLOAD_DOCUMENT(params.groupId, params.type),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data!.document;
  },

  async replaceDraftDocument(
    params: UploadDocumentParams,
  ): Promise<ProjectDocumentItem> {
    const formData = new FormData();
    formData.append("file", params.file);
    if (params.note) formData.append("note", params.note);
    const res = await apiClient.put<
      ApiResponse<{ document: ProjectDocumentItem }>
    >(
      API_ENDPOINTS.WORKSPACE.UPLOAD_DOCUMENT(params.groupId, params.type),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data!.document;
  },

  async submitDraftDocument(
    groupId: string,
    type: DocumentType,
  ): Promise<ProjectDocumentItem> {
    const res = await apiClient.post<
      ApiResponse<{ document: ProjectDocumentItem }>
    >(API_ENDPOINTS.WORKSPACE.SUBMIT_DOCUMENT(groupId, type));
    return res.data.data!.document;
  },

  async deleteDraftDocument(
    groupId: string,
    type: DocumentType,
  ): Promise<{ id: string }> {
    const res = await apiClient.delete<ApiResponse<{ id: string }>>(
      API_ENDPOINTS.WORKSPACE.UPLOAD_DOCUMENT(groupId, type),
    );
    return res.data.data!;
  },

  async updateDocumentStatus(
    params: UpdateDocumentStatusParams,
  ): Promise<ProjectDocumentItem> {
    const res = await apiClient.patch<
      ApiResponse<{ document: ProjectDocumentItem }>
    >(
      API_ENDPOINTS.WORKSPACE.DOCUMENT_STATUS(params.groupId, params.type),
      {
        status: params.status,
        ...(params.comment ? { comment: params.comment } : {}),
      },
    );
    return res.data.data!.document;
  },

  async getDocumentHistory(
    groupId: string,
    type: DocumentType,
  ): Promise<DocumentHistoryEvent[]> {
    const res = await apiClient.get<ApiResponse<DocumentHistoryEvent[]>>(
      API_ENDPOINTS.WORKSPACE.DOCUMENT_HISTORY(groupId, type),
    );
    return res.data.data ?? [];
  },

  async fetchVersionFileBlob(
    versionId: string,
    download = false,
  ): Promise<Blob> {
    const res = await apiClient.get<Blob>(
      API_ENDPOINTS.WORKSPACE.VERSION_FILE(versionId),
      {
        params: download ? { download: "true" } : undefined,
        responseType: "blob",
      },
    );
    return res.data;
  },

  async registerRepository(
    params: RegisterRepoParams,
  ): Promise<RepositoryReferenceItem> {
    const res = await apiClient.put<
      ApiResponse<{ repository: RepositoryReferenceItem }>
    >(API_ENDPOINTS.WORKSPACE.REPOSITORY(params.groupId), {
      url: params.url,
    });
    return res.data.data!.repository;
  },
};
