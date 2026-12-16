"use client";

import { ProposalsList } from "@/features/proposal-management/components";

export default function ProposalReviewPage() {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-[#3A5578] mb-6">Proposal Review</h1>
      <p className="text-gray-600 mb-6">
        Review submitted proposals and provide feedback to students.
      </p>
      <ProposalsList params={{ status: "PENDING_REVIEW", sortBy: "submittedAt", sortOrder: "asc" }} />
    </div>
  );
}
