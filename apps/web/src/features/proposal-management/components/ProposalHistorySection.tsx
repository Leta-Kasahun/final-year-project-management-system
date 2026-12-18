"use client";

import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDisplayDate, notify, getFriendlyErrorMessage, triggerBlobDownload } from "@/shared/utils";
import { proposalService } from "../services";
import type {
  ProposalHistoryEventDto,
  ProposalReviewDto,
  ProposalVersionDto,
} from "../types";
import {
  ProposalDecisionBadge,
  ProposalStatusBadge,
} from "./ProposalStatusBadge";

const ACTION_LABELS: Record<string, string> = {
  PROPOSAL_DRAFT_SAVED: "Draft saved",
  PROPOSAL_FILE_UPDATED: "Uploaded PDF replaced",
  PROPOSAL_SUBMITTED: "Proposal submitted for review",
  PROPOSAL_DELETED: "Proposal deleted",
  PROPOSAL_VERSION_UPLOADED: "Revised PDF uploaded",
  PROPOSAL_APPROVED: "Proposal approved",
  PROPOSAL_REJECTED: "Proposal rejected",
  PROPOSAL_REVISION_REQUESTED: "Revision requested",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface ProposalHistorySectionProps {
  versions: ProposalVersionDto[];
  reviews: ProposalReviewDto[];
  history: ProposalHistoryEventDto[];
  onPreviewVersion: (version: ProposalVersionDto) => void;
}

export function ProposalHistorySection({
  versions,
  reviews,
  history,
  onPreviewVersion,
}: ProposalHistorySectionProps) {
  const handleDownload = async (version: ProposalVersionDto) => {
    try {
      const blob = await proposalService.fetchVersionFileBlob(version.id, true);
      triggerBlobDownload(blob, version.fileName);
    } catch (error) {
      notify.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-3">
          <h3 className="text-sm font-semibold text-[#0F172A]">Version History</h3>
        </div>
        {versions.length === 0 ? (
          <p className="p-4 text-sm text-[#64748B]">No document versions found.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#F2F2F2] hover:bg-[#F2F2F2]">
                <TableHead className="text-xs font-semibold text-[#0F172A]">Version</TableHead>
                <TableHead className="text-xs font-semibold text-[#0F172A]">File</TableHead>
                <TableHead className="text-xs font-semibold text-[#0F172A]">Uploaded By</TableHead>
                <TableHead className="text-xs font-semibold text-[#0F172A]">Date</TableHead>
                <TableHead className="text-xs font-semibold text-[#0F172A]">Status</TableHead>
                <TableHead className="text-right text-xs font-semibold text-[#0F172A]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {versions.map((v) => (
                <TableRow key={v.id} className="border-[#E2E8F0] hover:bg-[#F0F9FF]">
                  <TableCell className="font-mono text-sm font-medium text-[#0F172A]">
                    v{v.versionNumber}
                  </TableCell>
                  <TableCell className="text-sm text-[#334155]">
                    {v.fileName}{" "}
                    <span className="text-xs text-[#64748B]">({formatFileSize(v.fileSize)})</span>
                  </TableCell>
                  <TableCell className="text-sm text-[#334155]">
                    {v.uploadedBy.firstName} {v.uploadedBy.lastName}
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDisplayDate(v.uploadedAt)}
                  </TableCell>
                  <TableCell>
                    <ProposalStatusBadge status={v.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onPreviewVersion(v)}
                        className="h-8 rounded-none border-[#E2E8F0] px-2.5 text-xs text-[#0F172A] hover:bg-[#EAF7FE] cursor-pointer"
                      >
                        <Eye className="size-3.5 text-[#48B5E8]" />
                        <span>View PDF</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void handleDownload(v)}
                        className="h-8 rounded-none border-[#E2E8F0] px-2.5 text-xs text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
                      >
                        <Download className="size-3.5 text-[#3A5578]" />
                        <span>Download</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {reviews.length > 0 ? (
        <div className="border border-[#E2E8F0] bg-white">
          <div className="border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">Committee Review Decisions</h3>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {reviews.map((review) => (
              <div key={review.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-[#0F172A]">
                    {review.reviewer.firstName} {review.reviewer.lastName}{" "}
                    <span className="text-xs text-[#64748B]">
                      · v{review.version.versionNumber} · {formatDisplayDate(review.reviewedAt)}
                    </span>
                  </div>
                  <ProposalDecisionBadge decision={review.decision} />
                </div>
                {review.comments ? (
                  <p className="text-sm text-[#334155]">
                    <span className="font-medium text-[#0F172A]">Comments: </span>
                    {review.comments}
                  </p>
                ) : null}
                {review.requiredCorrections ? (
                  <div className="border border-[#E2E8F0] bg-[#FEF2F2] p-3 text-sm text-[#DC2626]">
                    <p className="font-medium">Required Corrections:</p>
                    <p className="mt-1 text-[#334155]">{review.requiredCorrections}</p>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {history.length > 0 ? (
        <div className="border border-[#E2E8F0] bg-white">
          <div className="border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">Proposal Activity History</h3>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {history.map((event) => (
              <div
                key={event.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="text-sm text-[#0F172A]">
                  <span className="font-medium">
                    {ACTION_LABELS[event.action] ?? event.action}
                  </span>
                  {event.actor ? (
                    <span className="text-[#64748B]">
                      {" "}
                      by {event.actor.firstName} {event.actor.lastName}
                    </span>
                  ) : null}
                </div>
                <span className="text-xs text-[#64748B]">
                  {formatDisplayDate(event.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
