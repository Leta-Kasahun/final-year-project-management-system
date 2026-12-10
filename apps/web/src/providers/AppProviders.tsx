"use client";

import { ReactNode } from "react";
import { Toaster } from "sonner";
import { QueryProvider } from "./QueryProvider";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryProvider>
      {children}
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          style: {
            borderRadius: "0px",
          },
          classNames: {
            success: "!bg-[#ECFDF5] !border-[#10B981] !text-[#059669]",
            error: "!bg-[#FEF2F2] !border-[#DC2626] !text-[#DC2626]",
          },
        }}
      />
    </QueryProvider>
  );
}
