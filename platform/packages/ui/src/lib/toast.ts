import type { ReactNode } from "react";
import { toast as sonnerToast, type ExternalToast } from "sonner";

export const toast = {
  success: (message: string, options?: ExternalToast) => sonnerToast.success(message, options),
  error: (message: string, options?: ExternalToast) => sonnerToast.error(message, options),
  info: (message: ReactNode, options?: ExternalToast) => sonnerToast(message, options),
};
