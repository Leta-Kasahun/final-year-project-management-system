import { API_ENDPOINTS, USER_ROLES } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse, PaginatedResponse } from "@/shared/types";
import type {
  BulkProvisionResponse,
  ListStudentsParams,
  ProvisionStudentPayload,
  ProvisionStudentResponse,
  ProvisionedStudent,
} from "../types";

export const provisioningService = {
  async listStudents(
    params: ListStudentsParams,
  ): Promise<PaginatedResponse<ProvisionedStudent>> {
    const res = await apiClient.get<PaginatedResponse<ProvisionedStudent>>(
      API_ENDPOINTS.USERS.BASE,
      {
        params: {
          role: USER_ROLES.STUDENT,
          page: params.page,
          limit: params.limit,
          ...(params.search ? { search: params.search } : {}),
          ...(params.sortBy ? { sortBy: params.sortBy } : {}),
          ...(params.sortOrder ? { sortOrder: params.sortOrder } : {}),
        },
      },
    );
    return res.data;
  },

  async provisionStudent(
    payload: ProvisionStudentPayload,
  ): Promise<ProvisionStudentResponse> {
    const res = await apiClient.post<ApiResponse<ProvisionStudentResponse>>(
      API_ENDPOINTS.PROVISIONING.STUDENTS,
      payload,
    );
    return res.data.data!;
  },

  async bulkImportStudents(file: File): Promise<BulkProvisionResponse> {
    const formData = new FormData();
    formData.append("file", file);

    const res = await apiClient.post<ApiResponse<BulkProvisionResponse>>(
      `${API_ENDPOINTS.PROVISIONING.BULK_IMPORT}?format=json`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return res.data.data!;
  },

  async downloadTemplate(): Promise<Blob> {
    const res = await apiClient.get<Blob>(API_ENDPOINTS.PROVISIONING.TEMPLATE, {
      responseType: "blob",
    });
    return res.data;
  },
};
