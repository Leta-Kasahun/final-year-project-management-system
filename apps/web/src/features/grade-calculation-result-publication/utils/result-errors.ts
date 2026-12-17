import { ApiClientError } from "@/lib/apiClient";
import { getFriendlyErrorMessage } from "@/shared/utils";

export const WORKSPACE_UNAVAILABLE = "The result workspace is currently unavailable.";
export const RESULT_CHANGED = "This result has changed. Review the latest information before trying again.";

export function isMissingResultRoute(error: unknown) {
  return error instanceof ApiClientError &&
    error.statusCode === 404 &&
    error.code === "NOT_FOUND" &&
    /^Route (GET|POST|PATCH) \/api\/v1\/results(?:[/? ]|$)/.test(error.message);
}

export function requiresResultReview(error: unknown) {
  return error instanceof ApiClientError &&
    ([0, 408, 409].includes(error.statusCode) || error.statusCode >= 500);
}

export function describeResultError(error: unknown, fallback: string) {
  if (isMissingResultRoute(error)) return WORKSPACE_UNAVAILABLE;
  if (!(error instanceof ApiClientError)) return fallback;

  switch (error.statusCode) {
    case 401: return "Your session has expired. Please sign in again.";
    case 403: return "You do not have permission to access this result.";
    case 404: return "The requested result could not be found.";
    case 409: return RESULT_CHANGED;
    case 400:
    case 422: return getFriendlyErrorMessage(error, fallback);
    case 429: return "Too many requests. Wait a moment and try again.";
    default: return fallback;
  }
}
