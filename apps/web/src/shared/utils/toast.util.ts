import { toast } from "sonner";
import { getFriendlyErrorMessage } from "./error-message.util";

export const notify = {
  success(message: string, description?: string) {
    toast.success(message, description ? { description } : undefined);
  },

  error(error: unknown, fallback?: string) {
    const message = getFriendlyErrorMessage(error, fallback);
    toast.error(message);
  },

  info(message: string, description?: string) {
    toast.info(message, description ? { description } : undefined);
  },
};
