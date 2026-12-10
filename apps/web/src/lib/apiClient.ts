import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import { appConfig } from "@/config";
import { API_ENDPOINTS } from "@/constants";
import { useAuthStore } from "@/stores";

export interface ApiErrorResponse {
  success: false;
  code: string;
  message: string;
  errors?: unknown[];
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly errors?: unknown[];

  constructor(
    statusCode: number,
    message: string,
    code = "API_ERROR",
    errors?: unknown[],
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
  }
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const apiClient = axios.create({
  baseURL: appConfig.apiUrl,
  withCredentials: true,
  timeout: appConfig.requestTimeoutMs,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const accessToken = useAuthStore.getState().accessToken;
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshPromise: Promise<void> | null = null;

function isAuthBypassUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes(API_ENDPOINTS.AUTH.LOGIN) ||
    url.includes(API_ENDPOINTS.AUTH.REFRESH) ||
    url.includes(API_ENDPOINTS.AUTH.LOGOUT)
  );
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthBypassUrl(originalRequest.url)
    ) {
      originalRequest._retry = true;
      try {
        refreshPromise ??= apiClient
          .post(API_ENDPOINTS.AUTH.REFRESH)
          .then((res) => {
            const payload = res.data?.data;
            if (payload?.user) {
              useAuthStore
                .getState()
                .setSession(payload.user, payload.accessToken ?? null);
            }
          })
          .finally(() => {
            refreshPromise = null;
          });

        await refreshPromise;
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(toApiClientError(refreshError));
      }
    }

    return Promise.reject(toApiClientError(error));
  },
);

export function toApiClientError(err: unknown): ApiClientError {
  if (err instanceof ApiClientError) {
    return err;
  }
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    if (err.code === "ECONNABORTED") {
      return new ApiClientError(408, "Request timed out", "TIMEOUT");
    }
    if (!err.response) {
      return new ApiClientError(
        0,
        "Unable to reach the server",
        "NETWORK_ERROR",
      );
    }
    const status = err.response.status;
    const data = err.response.data;
    return new ApiClientError(
      status,
      data?.message ?? err.message ?? "Request failed",
      data?.code ?? "API_ERROR",
      data?.errors,
    );
  }
  if (err instanceof Error) {
    return new ApiClientError(500, err.message);
  }
  return new ApiClientError(500, "Unexpected error occurred");
}
