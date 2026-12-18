import { ApiClientError } from "@/lib/apiClient";

const CODE_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "Please sign in to continue.",
  TOKEN_EXPIRED: "Your session has expired. Please sign in again.",
  INVALID_TOKEN: "Your session is no longer valid. Please sign in again.",
  FORBIDDEN: "You do not have permission to perform this action.",
  NOT_FOUND: "The requested item could not be found.",
  CONFLICT: "This information is already in use. Please check and try again.",
  VALIDATION_ERROR: "Please check your input and fix any highlighted errors.",
  BAD_REQUEST: "Some of the information provided is not valid.",
  TOO_MANY_REQUESTS:
    "Too many attempts. Please wait a few minutes and try again.",
  INTERNAL_ERROR: "Something went wrong on our side. Please try again shortly.",
  INTERNAL_SERVER_ERROR:
    "Something went wrong on our side. Please try again shortly.",
  NETWORK_ERROR:
    "Unable to reach the server. Please check your internet connection.",
  TIMEOUT: "The request took too long. Please try again.",
};

const STATUS_MESSAGES: Record<number, string> = {
  400: "Please check your input and try again.",
  401: "Your session is invalid or expired. Please sign in again.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  409: "A record with this information already exists.",
  422: "Please review the entered details and try again.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on the server. Please try again later.",
  502: "The server is temporarily unavailable. Please try again shortly.",
  503: "The service is currently unavailable. Please try again shortly.",
};

function extractFirstValidationDetail(errors?: unknown[]): string | null {
  if (!errors || errors.length === 0) return null;
  for (const item of errors) {
    if (typeof item === "string" && item.trim()) return item;
    if (item && typeof item === "object") {
      for (const value of Object.values(item as Record<string, unknown>)) {
        if (Array.isArray(value) && typeof value[0] === "string") {
          return value[0];
        }
        if (value && typeof value === "object") {
          const nested = extractFirstValidationDetail([value]);
          if (nested) return nested;
        }
      }
    }
  }
  return null;
}

export function getFriendlyErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (!error) return fallback;

  if (typeof error === "string") {
    return error.trim() || fallback;
  }

  if (error instanceof ApiClientError) {
    if (error.code === "VALIDATION_ERROR") {
      const detail = extractFirstValidationDetail(error.errors);
      if (detail) return detail;
    }

    if (
      error.message &&
      error.statusCode < 500 &&
      !error.message.startsWith("Request failed") &&
      !/^Route\s+\w+\s+.*\s+not found$/i.test(error.message)
    ) {
      return error.message;
    }

    if (/^Route\s+\w+\s+.*\s+not found$/i.test(error.message)) {
      return "This service endpoint is currently unavailable. Please refresh the page and try again.";
    }

    return (
      CODE_MESSAGES[error.code] ??
      STATUS_MESSAGES[error.statusCode] ??
      fallback
    );
  }

  if (error instanceof Error) {
    if (error.message.toLowerCase().includes("network")) {
      return CODE_MESSAGES.NETWORK_ERROR;
    }
    if (error.message.toLowerCase().includes("timeout")) {
      return CODE_MESSAGES.TIMEOUT;
    }
    return error.message || fallback;
  }

  return fallback;
}
