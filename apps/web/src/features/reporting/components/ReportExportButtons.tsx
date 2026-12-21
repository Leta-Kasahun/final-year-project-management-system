"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { LoadingButton } from "@/shared/components";
import { useReportExport } from "../hooks/use-reporting";
import type {
  ReportExportType,
  ReportingFilters,
} from "../types/reporting.types";

interface ReportExportButtonsProps {
  report: ReportExportType;
  filters: ReportingFilters;
}

export function ReportExportButtons({
  report,
  filters,
}: ReportExportButtonsProps) {
  const exportMutation = useReportExport();

  return (
    <>
      <LoadingButton
        type="button"
        variant="outline"
        isLoading={exportMutation.isPending}
        loadingText="Exporting..."
        onClick={() =>
          exportMutation.mutate({ report, format: "csv", filters })
        }
        className="h-10 rounded-none border-[#E2E8F0] text-[#3A5578] hover:bg-[#F2F2F2]"
      >
        <Download className="size-4" />
        CSV
      </LoadingButton>
      <LoadingButton
        type="button"
        isLoading={exportMutation.isPending}
        loadingText="Exporting..."
        onClick={() =>
          exportMutation.mutate({ report, format: "xlsx", filters })
        }
        className="h-10 rounded-none bg-[#48B5E8] text-white hover:bg-[#279FD8]"
      >
        <FileSpreadsheet className="size-4" />
        Excel
      </LoadingButton>
    </>
  );
}
