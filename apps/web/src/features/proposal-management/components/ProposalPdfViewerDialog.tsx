"use client";

import { PdfViewerDialog } from "@/shared/components";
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
  return (
    <PdfViewerDialog
      open={Boolean(version)}
      title={
        version
          ? `${version.fileName} (v${version.versionNumber})`
          : "Proposal PDF"
      }
      subtitle="Proposal document"
      fileName={version?.fileName ?? "proposal.pdf"}
      queryKey={["proposal-version-blob", version?.id ?? ""]}
      fetchBlob={() => proposalService.fetchVersionFileBlob(version!.id)}
      onClose={onClose}
    />
  );
}
