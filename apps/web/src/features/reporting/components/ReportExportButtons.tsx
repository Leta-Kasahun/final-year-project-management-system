"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      <Button
        type="button"
        variant="outline"
        disabled={exportMutation.isPending}
        onClick={() =>
          exportMutation.mutate({ report, format: "csv", filters })
        }
        className="h-10 rounded-none border-[#E2E8F0] text-[#3A5578] hover:bg-[#F2F2F2]"
      >
        <Download className="size-4" />
        CSV
      </Button>
      <Button
        type="button"
        disabled={exportMutation.isPending}
        onClick={() =>
          exportMutation.mutate({ report, format: "xlsx", filters })
        }
        className="h-10 rounded-none bg-[#48B5E8] text-white hover:bg-[#279FD8]"
      >
        <FileSpreadsheet className="size-4" />
        Excel
      </Button>
    </>
  );
}
