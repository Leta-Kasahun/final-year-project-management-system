"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { triggerBlobDownload } from "@/shared/utils";
import { proposalService } from "../services";
import type { ProposalVersionDto } from "../types";

interface ProposalPdfViewerDialogProps {
  version: ProposalVersionDto | null;
  onClose: () => void;
}

export function ProposalPdfViewerDialog({
  version,
  onClose,
}: ProposalPdfViewerDialogProps) {
  const pdfQuery = useQuery({
    queryKey: ["proposal-version-blob", version?.id ?? ""],
    queryFn: () => proposalService.fetchVersionFileBlob(version!.id),
    enabled: Boolean(version),
  });

  const blob = pdfQuery.data ?? null;
  const blobUrl = useMemo(
    () => (blob ? URL.createObjectURL(blob) : null),
    [blob],
  );

  useEffect(() => {
    if (!blobUrl) return;
    return () => {
      URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const handleDownload = () => {
    if (!version || !blob) return;
    triggerBlobDownload(blob, version.fileName);
  };

  return (
    <Dialog open={Boolean(version)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[85vh] max-w-5xl flex-col gap-3 rounded-none border-[#E2E8F0] bg-white p-4 sm:p-6">
        <DialogHeader className="flex-row items-center justify-between gap-4 border-b border-[#E2E8F0] pb-3 pr-8">
          <div className="min-w-0">
            <DialogTitle className="flex items-center gap-2 truncate text-lg font-semibold text-[#0F172A]">
              <FileText className="size-4 shrink-0 text-[#48B5E8]" />
              <span className="truncate">
                {version ? `${version.fileName} (v${version.versionNumber})` : "Proposal PDF"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              In-app proposal document viewer
            </DialogDescription>
          </div>
          {blob ? (
            <Button
              type="button"
              size="sm"
              onClick={handleDownload}
              className="h-9 shrink-0 rounded-none bg-[#3A5578] px-3 text-white hover:bg-[#2D4565] cursor-pointer"
            >
              <Download className="size-4" />
              <span>Download</span>
            </Button>
          ) : null}
        </DialogHeader>

        <div className="min-h-0 flex-1 border border-[#E2E8F0] bg-[#F2F2F2]">
          {pdfQuery.isLoading ? (
            <div className="p-6">
              <DashboardSkeleton />
            </div>
          ) : pdfQuery.error ? (
            <div className="p-6">
              <ErrorAlert error={pdfQuery.error} title="Unable to load PDF preview" />
            </div>
          ) : blobUrl ? (
            <iframe
              src={blobUrl}
              title={version?.fileName ?? "Proposal PDF Preview"}
              className="h-full w-full border-0 bg-white"
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
