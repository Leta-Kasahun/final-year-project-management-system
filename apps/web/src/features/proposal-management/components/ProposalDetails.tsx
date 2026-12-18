"use client";

import { useState } from "react";
import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import {
  formatDisplayDate,
  getFriendlyErrorMessage,
  notify,
  triggerBlobDownload,
} from "@/shared/utils";
import {
  useProposal,
  useProposalHistory,
  useProposalReviews,
  useProposalVersions,
} from "../hooks";
import { proposalService } from "../services";
import type { ProposalVersionDto } from "../types";
import { ProposalHistorySection } from "./ProposalHistorySection";
import { ProposalPdfViewerDialog } from "./ProposalPdfViewerDialog";
import { ProposalStatusBadge } from "./ProposalStatusBadge";

interface ProposalDetailsProps {
  proposalId: string;
}

export function ProposalDetails({ proposalId }: ProposalDetailsProps) {
  const [previewVersion, setPreviewVersion] = useState<ProposalVersionDto | null>(null);
  const proposalQuery = useProposal(proposalId);
  const versionsQuery = useProposalVersions(proposalId);
  const reviewsQuery = useProposalReviews(proposalId);
  const historyQuery = useProposalHistory(proposalId);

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
      notify.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-[#E2E8F0] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div className="space-y-1">
            <h2 className="text-h3 text-[#0F172A]">
              {proposal.approvedTitle?.title ?? "Project Proposal"}
            </h2>
            <p className="text-small">
              {proposal.group ? `${proposal.group.name} · ` : ""}
              Submitted by {proposal.student.firstName} {proposal.student.lastName}
              {proposal.student.studentId ? ` (${proposal.student.studentId})` : ""}
            </p>
          </div>
          <ProposalStatusBadge status={proposal.status} />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
              Academic Cycle
            </dt>
            <dd className="mt-1 text-sm font-medium text-[#0F172A]">
              {proposal.group?.academicCycleName ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
              {proposal.status === "DRAFT" ? "Draft Created" : "Submitted"}
            </dt>
            <dd className="mt-1 text-sm text-[#334155]">
              {formatDisplayDate(proposal.submittedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
              Last Reviewed
            </dt>
            <dd className="mt-1 text-sm text-[#334155]">
              {proposal.lastReviewedAt ? formatDisplayDate(proposal.lastReviewedAt) : "Not reviewed yet"}
            </dd>
          </div>
        </dl>

        {proposal.currentVersion ? (
          <div className="mt-5 flex flex-col gap-3 border border-[#E2E8F0] bg-[#F2F2F2]/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#3A5578]">
                Current Document (v{proposal.currentVersion.versionNumber})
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
                <span>View PDF In App</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleDownloadCurrent()}
                className="h-9 rounded-none border-[#E2E8F0] bg-white px-3 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
              >
                <Download className="size-4 text-[#3A5578]" />
                <span>Download</span>
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <ProposalHistorySection
        versions={versionsQuery.data?.data ?? []}
        reviews={reviewsQuery.data?.data ?? []}
        history={historyQuery.data?.data ?? []}
        onPreviewVersion={setPreviewVersion}
      />

      <ProposalPdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />
    </div>
  );
}
