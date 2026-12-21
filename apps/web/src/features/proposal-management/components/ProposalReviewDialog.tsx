"use client";

import { useState } from "react";
import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { formatDisplayDate, notify, triggerBlobDownload } from "@/shared/utils";
import { useProposal } from "../hooks";
import { proposalService } from "../services";
import type { ProposalVersionDto } from "../types";
import { ProposalDrawer } from "./ProposalDrawer";
import { ProposalPdfViewerDialog } from "./ProposalPdfViewerDialog";
import { ProposalReviewForm } from "./ProposalReviewForm";
import { ProposalStatusBadge } from "./ProposalStatusBadge";

interface ProposalReviewDialogProps {
  proposalId: string | null;
  canReview: boolean;
  onClose: () => void;
}

export function ProposalReviewDialog({
  proposalId,
  canReview,
  onClose,
}: ProposalReviewDialogProps) {
  const [previewVersion, setPreviewVersion] = useState<ProposalVersionDto | null>(
    null,
  );
  const proposalQuery = useProposal(proposalId ?? "");
  const proposal = proposalQuery.data?.data;

  const subtitle = proposal
    ? `${proposal.group ? `${proposal.group.name} · ` : ""}${proposal.student.firstName} ${proposal.student.lastName}`
    : undefined;

  const handleDownloadCurrent = async () => {
    if (!proposal?.currentVersion) return;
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
    <>
      <ProposalDrawer
        open={Boolean(proposalId)}
        onClose={onClose}
        title={proposal?.approvedTitle?.title ?? "Proposal Review"}
        subtitle={subtitle}
        badge={proposal ? <ProposalStatusBadge status={proposal.status} /> : null}
      >
        {!proposalId ? null : proposalQuery.isLoading ? (
          <DashboardSkeleton />
        ) : proposalQuery.error ? (
          <ErrorAlert error={proposalQuery.error} title="Unable to load proposal" />
        ) : proposal ? (
          <div className="space-y-4">
            <div className="border border-[#E2E8F0] bg-white p-4">
              <div className="grid grid-cols-1 gap-3 border-b border-[#E2E8F0] pb-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-[#64748B]">Submitted</span>
                  <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                    {formatDisplayDate(proposal.submittedAt) || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-[#64748B]">Academic Cycle</span>
                  <p className="mt-0.5 text-sm font-medium text-[#0F172A]">
                    {proposal.group?.academicCycleName ?? "—"}
                  </p>
                </div>
              </div>

              {proposal.currentVersion ? (
                <div className="mt-3 space-y-2.5">
                  <div className="min-w-0">
                    <p className="text-xs text-[#64748B]">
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
                      onClick={() =>
                        setPreviewVersion(proposal.currentVersion ?? null)
                      }
                      className="h-8 rounded-none bg-[#48B5E8] px-3 text-xs text-white hover:bg-[#279FD8] cursor-pointer"
                    >
                      <Eye className="size-3.5" />
                      <span>View PDF</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void handleDownloadCurrent()}
                      className="h-8 rounded-none border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
                    >
                      <Download className="size-3.5 text-[#3A5578]" />
                      <span>Download</span>
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>

            {canReview &&
            proposal.status === "PENDING_REVIEW" &&
            proposal.currentVersion ? (
              <ProposalReviewForm
                proposalId={proposal.id}
                currentVersion={proposal.currentVersion}
                onSuccess={onClose}
              />
            ) : null}
          </div>
        ) : null}
      </ProposalDrawer>

      <ProposalPdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />
    </>
  );
}
