"use client";

import { format } from "date-fns";
import { ProposalStatusBadge } from "./ProposalStatusBadge";
import { ErrorAlert, DashboardSkeleton } from "@/shared/components";
import { useProposal, useProposalReviews, useProposalVersions } from "../hooks";

interface ProposalDetailsProps {
  proposalId: string;
}

export function ProposalDetails({ proposalId }: ProposalDetailsProps) {
  const { data: proposalData, isLoading, error } = useProposal(proposalId);
  const { data: versionsData } = useProposalVersions(proposalId);
  const { data: reviewsData } = useProposalReviews(proposalId);

  if (isLoading) return <DashboardSkeleton />;
  if (error) return <ErrorAlert error={error} />;
  if (!proposalData?.data) return <ErrorAlert error="Proposal not found" />;

  const proposal = proposalData.data;
  const versions = versionsData?.data || [];
  const reviews = reviewsData?.data || [];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8F0] p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-[#3A5578]">Proposal Details</h2>
            <p className="text-gray-600 mt-1">
              Submitted by {proposal.student.firstName} {proposal.student.lastName}
            </p>
          </div>
          <ProposalStatusBadge status={proposal.status} />
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-gray-500">Submitted At</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {format(new Date(proposal.submittedAt), "PPpp")}
            </dd>
          </div>

          {proposal.lastReviewedAt && (
            <div>
              <dt className="text-sm font-medium text-gray-500">Last Reviewed At</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {format(new Date(proposal.lastReviewedAt), "PPpp")}
              </dd>
            </div>
          )}

          {proposal.approvedAt && (
            <div>
              <dt className="text-sm font-medium text-gray-500">Approved At</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {format(new Date(proposal.approvedAt), "PPpp")}
              </dd>
            </div>
          )}
        </dl>

        {proposal.currentVersion && (
          <div className="mt-6 pt-6 border-t border-[#E2E8F0]">
            <h3 className="font-semibold text-[#3A5578] mb-2">Current Version</h3>
            <p className="text-sm">
              <strong>File:</strong> {proposal.currentVersion.fileName}
            </p>
            <p className="text-sm">
              <strong>Version:</strong> {proposal.currentVersion.versionNumber}
            </p>
            <p className="text-sm">
              <strong>Uploaded:</strong>{" "}
              {format(new Date(proposal.currentVersion.uploadedAt), "PPpp")}
            </p>
          </div>
        )}
      </div>

      {versions.length > 0 && (
        <div className="bg-white border border-[#E2E8F0] p-6">
          <h3 className="font-semibold text-[#3A5578] mb-4">Version History</h3>
          <div className="space-y-3">
            {versions.map((version) => (
              <div key={version.id} className="border-l-4 border-[#48B5E8] pl-4 py-2">
                <p className="font-medium">Version {version.versionNumber}</p>
                <p className="text-sm text-gray-600">{version.fileName}</p>
                <p className="text-xs text-gray-500">
                  Uploaded by {version.uploadedBy.firstName} {version.uploadedBy.lastName} on{" "}
                  {format(new Date(version.uploadedAt), "PPp")}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="bg-white border border-[#E2E8F0] p-6">
          <h3 className="font-semibold text-[#3A5578] mb-4">Review History</h3>
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="border border-[#E2E8F0] p-4">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-medium">
                    {review.reviewer.firstName} {review.reviewer.lastName}
                  </p>
                  <span
                    className={`text-sm px-2 py-1 ${
                      review.decision === "APPROVE"
                        ? "bg-green-100 text-green-800"
                        : review.decision === "REJECT"
                          ? "bg-red-100 text-red-800"
                          : "bg-orange-100 text-orange-800"
                    }`}
                  >
                    {review.decision.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-2">
                  {format(new Date(review.reviewedAt), "PPpp")} • Version{" "}
                  {review.version.versionNumber}
                </p>
                {review.comments && (
                  <div className="mt-2">
                    <p className="text-sm font-medium">Comments:</p>
                    <p className="text-sm text-gray-700 mt-1">{review.comments}</p>
                  </div>
                )}
                {review.requiredCorrections && (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-orange-700">Required Corrections:</p>
                    <p className="text-sm text-gray-700 mt-1">{review.requiredCorrections}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
