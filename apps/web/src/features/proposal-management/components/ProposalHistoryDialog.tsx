"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, FormSkeleton } from "@/shared/components";
import {
  useProposal,
  useProposalHistory,
  useProposalReviews,
  useProposalVersions,
} from "../hooks";
import type { ProposalVersionDto } from "../types";
import { ProposalDrawer } from "./ProposalDrawer";
import { ProposalHistorySection } from "./ProposalHistorySection";
import { ProposalPdfViewerDialog } from "./ProposalPdfViewerDialog";
import { ProposalStatusBadge } from "./ProposalStatusBadge";

interface ProposalHistoryDialogProps {
  proposalId: string | null;
  onClose: () => void;
}

export function ProposalHistoryDialog({
  proposalId,
  onClose,
}: ProposalHistoryDialogProps) {
  const [previewVersion, setPreviewVersion] = useState<ProposalVersionDto | null>(
    null,
  );
  const proposalQuery = useProposal(proposalId ?? "");
  const versionsQuery = useProposalVersions(proposalId ?? "");
  const reviewsQuery = useProposalReviews(proposalId ?? "");
  const historyQuery = useProposalHistory(proposalId ?? "");

  const isLoading =
    versionsQuery.isLoading || reviewsQuery.isLoading || historyQuery.isLoading;
  const error =
    proposalQuery.error ??
    versionsQuery.error ??
    reviewsQuery.error ??
    historyQuery.error;
  const proposal = proposalQuery.data?.data;

  const subtitle = proposal
    ? `${proposal.group ? `${proposal.group.name} · ` : ""}${proposal.student.firstName} ${proposal.student.lastName}`
    : undefined;

  return (
    <>
      <ProposalDrawer
        open={Boolean(proposalId)}
        onClose={onClose}
        title={proposal?.approvedTitle?.title ?? "Review History"}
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
        {!proposalId ? null : isLoading ? (
          <FormSkeleton fields={4} />
        ) : error ? (
          <ErrorAlert error={error} title="Unable to load history" />
        ) : (
          <ProposalHistorySection
            versions={versionsQuery.data?.data ?? []}
            reviews={reviewsQuery.data?.data ?? []}
            history={historyQuery.data?.data ?? []}
            onPreviewVersion={setPreviewVersion}
          />
        )}
      </ProposalDrawer>

      <ProposalPdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />
    </>
  );
}
