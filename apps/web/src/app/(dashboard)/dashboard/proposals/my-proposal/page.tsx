"use client";

import { ProposalDetails, ProposalSubmissionForm } from "@/features/proposal-management/components";
import { useProposals } from "@/features/proposal-management/hooks";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";

export default function MyProposalPage() {
  const { data, isLoading, error } = useProposals();

  if (isLoading) return <DashboardSkeleton />;
  if (error) return <ErrorAlert error={error} />;

  const myProposal = data?.data?.[0];

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-[#3A5578] mb-6">My Proposal</h1>

      {myProposal ? (
        <ProposalDetails proposalId={myProposal.id} />
      ) : (
        <div className="bg-white border border-[#E2E8F0] p-6">
          <h2 className="text-xl font-semibold text-[#3A5578] mb-4">Submit Your Proposal</h2>
          <p className="text-gray-600 mb-6">
            Upload your project proposal document in PDF format. Make sure your proposal includes
            all required sections.
          </p>
          <ProposalSubmissionForm />
        </div>
      )}
    </div>
  );
}
