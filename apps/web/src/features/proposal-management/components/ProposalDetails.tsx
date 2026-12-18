"use client";

import { useState } from "react";
import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { formatDisplayDate, notify, triggerBlobDownload } from "@/shared/utils";
import { useProposal } from "../hooks";
import { proposalService } from "../services";
import type { ProposalVersionDto } from "../types";
import { ProposalPdfViewerDialog } from "./ProposalPdfViewerDialog";
import { ProposalStatusBadge } from "./ProposalStatusBadge";

interface ProposalDetailsProps {
  proposalId: string;
}

export function ProposalDetails({ proposalId }: ProposalDetailsProps) {
  const [previewVersion, setPreviewVersion] = useState<ProposalVersionDto | null>(
    null,
  );
  const proposalQuery = useProposal(proposalId);

  if (proposalQuery.isLoading) return <DashboardSkeleton />;
  if (proposalQuery.error) {
    return <ErrorAlert error={proposalQuery.error} title="Unable to load proposal" />;
  }

  const proposal = proposalQuery.data?.data;
  if (!proposal) return <ErrorAlert error="Proposal not found" />;

  const handleDownloadCurrent = async () => {
    if (!proposal.currentVersion) return;
    try {
      const blob = await proposalService.fetchVersionFileBlob(
        proposal.currentVersion.id,
        true,
      );
      triggerBlobDownload(blob, proposal.currentVersion.fileName);
    } catch (error) {
      notify.error(error);
    }
  };

  return (
    <div className="border border-[#E2E8F0] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <dl className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Academic Cycle</dt>
            <dd className="mt-1 text-sm font-medium text-[#0F172A]">
              {proposal.group?.academicCycleName ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">
              {proposal.status === "DRAFT" ? "Created" : "Submitted"}
            </dt>
            <dd className="mt-1 text-sm text-[#334155]">
              {formatDisplayDate(proposal.submittedAt) || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748B]">Reviewed</dt>
            <dd className="mt-1 text-sm text-[#334155]">
              {proposal.lastReviewedAt
                ? formatDisplayDate(proposal.lastReviewedAt)
                : "—"}
            </dd>
          </div>
        </dl>
        <ProposalStatusBadge status={proposal.status} />
      </div>

      {proposal.currentVersion ? (
        <div className="mt-4 flex flex-col gap-3 border border-[#E2E8F0] bg-[#F2F2F2] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#64748B]">
              Current PDF (v{proposal.currentVersion.versionNumber})
            </p>
            <p className="truncate text-sm font-medium text-[#0F172A]">
              {proposal.currentVersion.fileName}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setPreviewVersion(proposal.currentVersion ?? null)}
              className="h-9 rounded-none bg-[#48B5E8] px-3 text-white hover:bg-[#279FD8] cursor-pointer"
            >
              <Eye className="size-4" />
              <span>View PDF</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleDownloadCurrent()}
              className="h-9 rounded-none border-[#E2E8F0] bg-white px-3 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              <Download className="size-4" />
              <span>Download</span>
            </Button>
          </div>
        </div>
      ) : null}

      <ProposalPdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />
    </div>
  );
}
