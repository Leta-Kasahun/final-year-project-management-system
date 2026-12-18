import type { ReactNode } from "react";
import { ErrorAlert, TableSkeleton } from "@/shared/components";

interface ReportPanelProps {
  isLoading: boolean;
  error: unknown;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: ReactNode;
}

export function ReportPanel({
  isLoading,
  error,
  isEmpty = false,
  emptyMessage = "No report data matches these filters.",
  children,
}: ReportPanelProps) {
  if (isLoading) return <TableSkeleton rows={5} />;
  if (error) {
    return <ErrorAlert error={error} title="Unable to load report" />;
  }
  if (isEmpty) {
    return (
      <div className="border border-[#E2E8F0] bg-white px-6 py-10 text-center text-sm text-[#64748B]">
        {emptyMessage}
      </div>
    );
  }
  return children;
}
