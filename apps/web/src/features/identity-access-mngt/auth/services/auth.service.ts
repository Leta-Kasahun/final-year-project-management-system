import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse } from "@/shared/types";
import type {
  AuthResponseData,
  ChangePasswordPayload,
  FirstLoginSetupPayload,
  LoginPayload,
} from "../types";

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponseData> {
    const res = await apiClient.post<ApiResponse<AuthResponseData>>(
      API_ENDPOINTS.AUTH.LOGIN,
      payload,
    );
    return res.data.data!;
  },

  async logout(): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  },

  async getMe(): Promise<AuthResponseData> {
    const res = await apiClient.get<ApiResponse<AuthResponseData>>(
      API_ENDPOINTS.AUTH.ME,
    );
    return res.data.data!;
  },

  async changePassword(
    payload: ChangePasswordPayload,
  ): Promise<AuthResponseData> {
    const res = await apiClient.post<ApiResponse<AuthResponseData>>(
      API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
      payload,
    );
    return res.data.data!;
  },

  async completeFirstLoginSetup(
    payload: FirstLoginSetupPayload,
  ): Promise<AuthResponseData> {
    const res = await apiClient.post<ApiResponse<AuthResponseData>>(
      API_ENDPOINTS.AUTH.FIRST_LOGIN_SETUP,
      payload,
    );
    return res.data.data!;
  },
};
