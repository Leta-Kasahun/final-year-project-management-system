"use client";

import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/shared/utils/date.util";
import { notify } from "@/shared/utils";
import { appealService } from "../services/appeal.service";
import type { AppealDocumentDto } from "../types/appeal.types";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AppealDocumentsSection({
  appealId,
  documents,
}: {
  appealId: string;
  documents: AppealDocumentDto[];
}) {
  const handleDownload = async (doc: AppealDocumentDto) => {
    try {
      await appealService.downloadDocument(appealId, doc.id, doc.originalName);
    } catch {
      notify.error("Unable to download supporting document.");
    }
  };

  if (documents.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        No supporting documents attached.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border-default border border-border-default bg-bg-surface">
      {documents.map((doc) => (
        <li
          key={doc.id}
          className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm"
        >
          <div className="flex min-w-0 items-center gap-2">
            <FileText className="size-4 shrink-0 text-accent" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate font-medium text-text-primary">
                {doc.originalName}
              </p>
              <p className="text-xs text-text-secondary">
                {formatFileSize(doc.sizeBytes)} &middot;{" "}
                {doc.context === "ADDITIONAL_INFORMATION"
                  ? "Additional info"
                  : "Initial submission"}{" "}
                &middot; {formatDateTime(doc.createdAt)}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-none"
            onClick={() => void handleDownload(doc)}
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
