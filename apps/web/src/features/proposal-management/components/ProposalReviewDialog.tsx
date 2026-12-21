"use client";

import { useState } from "react";
import { Download, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, FormSkeleton } from "@/shared/components";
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
        footer={
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
            >
              Close
            </Button>
          </div>
        }
      >
        {!proposalId ? null : proposalQuery.isLoading ? (
          <FormSkeleton fields={4} />
        ) : proposalQuery.error ? (
          <ErrorAlert error={proposalQuery.error} title="Unable to load proposal" />
        ) : proposal ? (
          <div key={proposal.id} className="divide-y divide-[#E2E8F0]">
            <section className="space-y-4 pb-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Submission Summary
              </h3>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    Submitted
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                    {formatDisplayDate(proposal.submittedAt) || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#64748B]">
                    Academic Cycle
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#0F172A]">
                    {proposal.group?.academicCycleName ?? "—"}
                  </dd>
                </div>
              </dl>

              {proposal.currentVersion ? (
                <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText
                      className="size-4 shrink-0 text-[#3A5578]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-[#64748B]">
                        Current PDF (v{proposal.currentVersion.versionNumber})
                      </p>
                      <p className="truncate text-sm font-medium text-[#0F172A]">
                        {proposal.currentVersion.fileName}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setPreviewVersion(proposal.currentVersion ?? null)
                      }
                      className="h-8 cursor-pointer rounded-none bg-[#48B5E8] px-3 text-xs text-white hover:bg-[#279FD8]"
                    >
                      <Eye className="size-3.5" />
                      <span>View PDF</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void handleDownloadCurrent()}
                      className="h-8 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-3 text-xs text-[#0F172A] hover:bg-[#F0F9FF]"
                    >
                      <Download className="size-3.5 text-[#3A5578]" />
                      <span>Download</span>
                    </Button>
                  </div>
                </div>
              ) : null}
            </section>

            {canReview &&
            proposal.status === "PENDING_REVIEW" &&
            proposal.currentVersion ? (
              <section className="pt-5">
                <ProposalReviewForm
                  proposalId={proposal.id}
                  currentVersion={proposal.currentVersion}
                  onSuccess={onClose}
                />
              </section>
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
