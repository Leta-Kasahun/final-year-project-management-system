import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse } from "@/shared/types";
import type {
  GroupWorkspaceResponse,
  ProjectDocumentItem,
  RegisterRepoParams,
  RepositoryReferenceItem,
  UploadDocumentParams,
} from "../types";

export const workspaceService = {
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
    const res = await apiClient.post<
      ApiResponse<{ document: ProjectDocumentItem }>
    >(
      API_ENDPOINTS.WORKSPACE.UPLOAD_DOCUMENT(params.groupId, params.type),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data!.document;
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

  async getRepository(
    groupId: string,
  ): Promise<RepositoryReferenceItem | null> {
    const res = await apiClient.get<
      ApiResponse<{ repository: RepositoryReferenceItem | null }>
    >(API_ENDPOINTS.WORKSPACE.REPOSITORY(groupId));
    return res.data.data!.repository;
  },
};
