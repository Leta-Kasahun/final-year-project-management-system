"use client";

import { Download, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openOrDownloadTitlePdf } from "../utils";

interface TitlePdfActionsProps {
  titleId: string | null;
  fileName: string | null;
  fileSizeBytes?: number | null;
  hasFile: boolean;
}

export function TitlePdfActions({
  titleId,
  fileName,
  hasFile,
}: TitlePdfActionsProps) {
  if (!hasFile || !titleId) {
    return (
      <div className="flex h-10 items-center border border-dashed border-border-default bg-bg-main/40 px-3 text-xs text-text-secondary">
        No PDF attached yet
      </div>
    );
  }

  return (
    <div className="flex h-10 items-center justify-between gap-2 border border-border-default bg-bg-main/60 px-3">
      <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-text-primary">
        <FileText className="size-4 shrink-0 text-accent" />
        <span className="truncate font-medium" title={fileName ?? undefined}>
          {fileName ?? "document.pdf"}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void openOrDownloadTitlePdf(titleId, fileName, false)}
          className="h-7 cursor-pointer rounded-none border-border-default bg-bg-surface px-2 text-xs text-text-primary hover:bg-bg-active"
        >
          <Eye className="size-3.5" />
          <span>View</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void openOrDownloadTitlePdf(titleId, fileName, true)}
          className="h-7 cursor-pointer rounded-none border-border-default bg-bg-surface px-2 text-xs text-text-primary hover:bg-bg-active"
        >
          <Download className="size-3.5" />
          <span>Download</span>
        </Button>
      </div>
    </div>
  );
}
