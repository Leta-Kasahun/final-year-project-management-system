import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse, PaginatedResponse } from "@/shared/types";
import type {
  CreateUserPayload,
  ListUsersParams,
  UpdateUserPayload,
  UserCredentialsResult,
  UserItem,
} from "../types";

export const userService = {
  async listUsers(params: ListUsersParams): Promise<PaginatedResponse<UserItem>> {
    const res = await apiClient.get<PaginatedResponse<UserItem>>(
      API_ENDPOINTS.USERS.BASE,
      {
        params: {
          page: params.page,
          limit: params.limit,
          ...(params.role ? { role: params.role } : {}),
          ...(params.search ? { search: params.search } : {}),
          ...(params.sortBy ? { sortBy: params.sortBy } : {}),
          ...(params.sortOrder ? { sortOrder: params.sortOrder } : {}),
        },
      },
    );
    return res.data;
  },

  async createUser(payload: CreateUserPayload): Promise<UserCredentialsResult> {
    const res = await apiClient.post<ApiResponse<UserCredentialsResult>>(
      API_ENDPOINTS.USERS.BASE,
      payload,
    );
    return res.data.data!;
  },

  async updateUser(id: string, payload: UpdateUserPayload): Promise<UserItem> {
    const res = await apiClient.patch<ApiResponse<{ user: UserItem }>>(
      API_ENDPOINTS.USERS.BY_ID(id),
      payload,
    );
    return res.data.data!.user;
  },

  async updateUserStatus(id: string, isActive: boolean): Promise<UserItem> {
    const res = await apiClient.patch<ApiResponse<{ user: UserItem }>>(
      API_ENDPOINTS.USERS.STATUS(id),
      { isActive },
    );
    return res.data.data!.user;
  },

  async resetPassword(id: string): Promise<UserCredentialsResult> {
    const res = await apiClient.post<ApiResponse<UserCredentialsResult>>(
      API_ENDPOINTS.USERS.RESET_PASSWORD(id),
    );
    return res.data.data!;
  },
};
