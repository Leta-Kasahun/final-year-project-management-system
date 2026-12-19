"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  FileText,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib";
import { triggerBlobDownload } from "../utils";
import { ErrorAlert } from "./ErrorAlert";
import { DashboardSkeleton } from "./PageSkeleton";

const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;

interface PdfViewerDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  fileName?: string;
  queryKey: readonly unknown[];
  fetchBlob: () => Promise<Blob>;
  onClose: () => void;
}

export function PdfViewerDialog({
  open,
  title,
  subtitle = "Document preview",
  fileName = "document.pdf",
  queryKey,
  fetchBlob,
  onClose,
}: PdfViewerDialogProps) {
  const [zoom, setZoom] = useState(100);
  const [expanded, setExpanded] = useState(false);

  const pdfQuery = useQuery({
    queryKey,
    queryFn: fetchBlob,
    enabled: open,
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

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setZoom(100);
      setExpanded(false);
      onClose();
    }
  };

  const handleDownload = () => {
    if (!blob) return;
    triggerBlobDownload(blob, fileName);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "flex flex-col gap-3 rounded-none border-[#E2E8F0] bg-white p-4 sm:p-5",
          expanded
            ? "h-[94vh] w-[95vw] max-w-6xl sm:max-w-6xl"
            : "h-[88vh] w-[92vw] max-w-4xl sm:max-w-4xl",
        )}
      >
        <DialogHeader className="flex flex-col gap-2 border-b border-[#E2E8F0] pb-3 pr-12 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <DialogTitle className="flex items-center gap-2 truncate text-base font-semibold text-[#0F172A]">
              <FileText className="size-4 shrink-0 text-[#48B5E8]" />
              <span className="truncate">{title}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64748B]">
              {subtitle}
            </DialogDescription>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Zoom out"
              disabled={!blobUrl || zoom <= MIN_ZOOM}
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
              className="h-8 rounded-none border-[#E2E8F0] bg-white px-2 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              <ZoomOut className="size-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Reset zoom"
              disabled={!blobUrl}
              onClick={() => setZoom(100)}
              className="h-8 min-w-14 rounded-none border-[#E2E8F0] bg-white px-2 font-mono text-xs text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              {zoom}%
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Zoom in"
              disabled={!blobUrl || zoom >= MAX_ZOOM}
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
              className="h-8 rounded-none border-[#E2E8F0] bg-white px-2 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              <ZoomIn className="size-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label={expanded ? "Restore viewer size" : "Expand viewer"}
              onClick={() => setExpanded((prev) => !prev)}
              className="h-8 rounded-none border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              {expanded ? (
                <>
                  <Minimize2 className="size-3.5" />
                  <span>Collapse</span>
                </>
              ) : (
                <>
                  <Maximize2 className="size-3.5" />
                  <span>Expand</span>
                </>
              )}
            </Button>
            {blob ? (
              <Button
                type="button"
                size="sm"
                onClick={handleDownload}
                className="h-8 rounded-none bg-[#3A5578] px-3 text-xs text-white hover:bg-[#2D4565] cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>Download</span>
              </Button>
            ) : null}
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-hidden border border-[#E2E8F0] bg-[#F2F2F2]">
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
              key={`${blobUrl}-${zoom}`}
              src={`${blobUrl}#toolbar=0&navpanes=0&scrollbar=1&zoom=${zoom}`}
              title={title}
              className="h-full w-full border-0 bg-white"
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
