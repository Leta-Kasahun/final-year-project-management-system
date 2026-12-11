"use client";

import { Download, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPdfSize, openOrDownloadTitlePdf } from "../utils";

interface TitlePdfActionsProps {
  titleId: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  hasFile: boolean;
}

export function TitlePdfActions({
  titleId,
  fileName,
  fileSizeBytes,
  hasFile,
}: TitlePdfActionsProps) {
  if (!hasFile || !titleId) {
    return (
      <span className="text-xs text-[#64748B]">No PDF attached yet</span>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border border-[#E2E8F0] bg-[#F2F2F2]/60 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2 text-xs text-[#0F172A]">
        <FileText className="size-4 shrink-0 text-[#3A5578]" />
        <span className="truncate font-medium">{fileName ?? "document.pdf"}</span>
        <span className="shrink-0 text-[#64748B]">
          ({formatPdfSize(fileSizeBytes)})
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void openOrDownloadTitlePdf(titleId, fileName, false)}
          className="h-7 rounded-none border-[#E2E8F0] bg-white px-2 text-xs text-[#0F172A] hover:bg-[#EAF7FE] cursor-pointer"
        >
          <Eye className="size-3.5" />
          <span>View</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void openOrDownloadTitlePdf(titleId, fileName, true)}
          className="h-7 rounded-none border-[#E2E8F0] bg-white px-2 text-xs text-[#0F172A] hover:bg-[#EAF7FE] cursor-pointer"
        >
          <Download className="size-3.5" />
          <span>Download</span>
        </Button>
      </div>
    </div>
  );
}
