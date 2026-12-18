"use client";

import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDisplayDate, notify, triggerBlobDownload } from "@/shared/utils";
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

const ACTION_CONFIG: Record<string, { label: string; dotClass: string }> = {
  PROPOSAL_DRAFT_SAVED: { label: "Draft saved", dotClass: "bg-[#3A5578]" },
  PROPOSAL_FILE_UPDATED: { label: "File replaced", dotClass: "bg-[#48B5E8]" },
  PROPOSAL_SUBMITTED: { label: "Submitted for review", dotClass: "bg-[#48B5E8]" },
  PROPOSAL_DELETED: { label: "Deleted", dotClass: "bg-[#DC2626]" },
  PROPOSAL_VERSION_UPLOADED: { label: "Revision uploaded", dotClass: "bg-[#48B5E8]" },
  PROPOSAL_APPROVED: { label: "Approved", dotClass: "bg-[#10B981]" },
  PROPOSAL_REJECTED: { label: "Rejected", dotClass: "bg-[#DC2626]" },
  PROPOSAL_REVISION_REQUESTED: { label: "Revision requested", dotClass: "bg-[#3A5578]" },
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
      notify.error(error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-2.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">Versions</h3>
          <span className="font-mono text-xs text-[#64748B]">
            {versions.length}
          </span>
        </div>
        {versions.length === 0 ? (
          <p className="p-4 text-sm text-[#64748B]">No versions uploaded.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {versions.map((v) => (
              <div
                key={v.id}
                className="space-y-2.5 p-3.5 transition-colors hover:bg-[#F0F9FF]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="shrink-0 border border-[#E2E8F0] bg-[#F2F2F2] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#0F172A]">
                      v{v.versionNumber}
                    </span>
                    <span className="truncate text-sm font-medium text-[#0F172A]">
                      {v.fileName}
                    </span>
                  </div>
                  <div className="shrink-0">
                    <ProposalStatusBadge status={v.status} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#64748B]">
                    {v.uploadedBy.firstName} {v.uploadedBy.lastName} ·{" "}
                    {formatFileSize(v.fileSize)} · {formatDisplayDate(v.uploadedAt)}
                  </p>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onPreviewVersion(v)}
                      className="h-8 rounded-none bg-[#48B5E8] px-2.5 text-xs text-white hover:bg-[#279FD8] cursor-pointer"
                    >
                      <Eye className="size-3.5" />
                      <span>View PDF</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void handleDownload(v)}
                      className="h-8 rounded-none border-[#E2E8F0] bg-white px-2.5 text-xs text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
                    >
                      <Download className="size-3.5 text-[#3A5578]" />
                      <span>Download</span>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-2.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Review Decisions
          </h3>
          <span className="font-mono text-xs text-[#64748B]">
            {reviews.length}
          </span>
        </div>
        {reviews.length === 0 ? (
          <p className="p-4 text-sm text-[#64748B]">No reviews recorded yet.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {reviews.map((review) => (
              <div key={review.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-[#0F172A]">
                    {review.reviewer.firstName} {review.reviewer.lastName}
                    <span className="ml-2 font-mono text-xs text-[#64748B]">
                      v{review.version.versionNumber} ·{" "}
                      {formatDisplayDate(review.reviewedAt)}
                    </span>
                  </div>
                  <ProposalDecisionBadge decision={review.decision} />
                </div>
                {review.comments ? (
                  <p className="text-sm text-[#334155]">{review.comments}</p>
                ) : null}
                {review.requiredCorrections ? (
                  <div className="border-l-2 border-[#DC2626] bg-[#FEF2F2] px-3 py-2 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#DC2626]">
                      Required Corrections
                    </p>
                    <p className="mt-1 text-[#334155]">
                      {review.requiredCorrections}
                    </p>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      {history.length > 0 ? (
        <div className="border border-[#E2E8F0] bg-white">
          <div className="border-b border-[#E2E8F0] bg-[#EAF0F6] px-4 py-2.5">
            <h3 className="text-sm font-semibold text-[#0F172A]">Timeline</h3>
          </div>
          <div className="p-4">
            <ol className="relative space-y-4 border-l-2 border-[#E2E8F0] pl-4">
              {history.map((event) => {
                const cfg = ACTION_CONFIG[event.action] ?? {
                  label: event.action,
                  dotClass: "bg-[#64748B]",
                };
                return (
                  <li key={event.id} className="relative">
                    <span
                      className={`absolute top-1.5 -left-[21px] size-2.5 ${cfg.dotClass}`}
                    />
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-[#0F172A]">
                        <span className="font-medium">{cfg.label}</span>
                        {event.actor ? (
                          <span className="text-[#64748B]">
                            {" "}
                            · {event.actor.firstName} {event.actor.lastName}
                          </span>
                        ) : null}
                      </p>
                      <span className="text-xs text-[#64748B]">
                        {formatDisplayDate(event.createdAt)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      ) : null}
    </div>
  );
}
