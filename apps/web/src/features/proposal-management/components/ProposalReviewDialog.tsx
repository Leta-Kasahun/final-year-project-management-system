"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { useProposal } from "../hooks";
import { ProposalDetails } from "./ProposalDetails";
import { ProposalReviewForm } from "./ProposalReviewForm";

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
  const proposalQuery = useProposal(proposalId ?? "");
  const proposal = proposalQuery.data?.data;

  return (
    <Dialog open={Boolean(proposalId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-none border-[#E2E8F0] bg-[#F2F2F2] p-4 sm:p-6">
        <DialogHeader className="border-b border-[#E2E8F0] bg-white p-4">
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            {proposal?.approvedTitle?.title ?? "Proposal Inspection"}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#64748B]">
            Inspect proposal PDF versions, review history, and record committee decisions.
          </DialogDescription>
        </DialogHeader>

        {!proposalId ? null : proposalQuery.isLoading ? (
          <DashboardSkeleton />
        ) : proposalQuery.error ? (
          <ErrorAlert error={proposalQuery.error} title="Unable to load proposal" />
        ) : proposal ? (
          <div className="space-y-6">
            <ProposalDetails proposalId={proposal.id} />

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
      </DialogContent>
    </Dialog>
  );
}
