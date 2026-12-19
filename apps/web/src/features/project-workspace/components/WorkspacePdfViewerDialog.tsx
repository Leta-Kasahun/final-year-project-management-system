"use client";

import { PdfViewerDialog } from "@/shared/components";
import { workspaceService } from "../services";
import type { DocumentVersionItem } from "../types";

interface WorkspacePdfViewerDialogProps {
  version: Pick<
    DocumentVersionItem,
    "id" | "versionNumber" | "fileName"
  > | null;
  onClose: () => void;
}

export function WorkspacePdfViewerDialog({
  version,
  onClose,
}: WorkspacePdfViewerDialogProps) {
  return (
    <PdfViewerDialog
      open={Boolean(version)}
      title={version?.fileName ?? "SRS Document Preview"}
      subtitle={
        version ? `SRS Version v${version.versionNumber}` : "Document preview"
      }
      fileName={version?.fileName ?? "srs-document.pdf"}
      queryKey={["workspace-version-pdf", version?.id ?? ""]}
      fetchBlob={() => workspaceService.fetchVersionFileBlob(version!.id, false)}
      onClose={onClose}
    />
  );
}
