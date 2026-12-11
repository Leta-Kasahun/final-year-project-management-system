"use client";

import { use, Suspense } from "react";
import { ProposalDetails, ProposalReviewForm } from "@/features/proposal-management/components";
import { useProposal } from "@/features/proposal-management/hooks";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { useAuthStore } from "@/stores";
import { USER_ROLES } from "@/constants/roles";

export const dynamicParams = true;

interface PageProps {
  params: Promise<{ id: string }>;
}

function ProposalContent({ id }: { id: string }) {
  const { user } = useAuthStore();
  const { data, isLoading, error } = useProposal(id);

  if (isLoading) return <DashboardSkeleton />;
  if (error) return <ErrorAlert error={error} />;
  if (!data?.data) return <ErrorAlert error="Proposal not found" />;

  const proposal = data.data;
  const canReview = user?.role === USER_ROLES.PROPOSAL_COMMITTEE ||
    user?.role === USER_ROLES.SUPER_ADMIN;
  const needsReview = proposal.status === "PENDING_REVIEW";

  return (
    <div className="space-y-6">
      <ProposalDetails proposalId={id} />

      {canReview && needsReview && proposal.currentVersion && (
        <ProposalReviewForm
          proposalId={id}
          currentVersion={proposal.currentVersion}
        />
      )}
    </div>
  );
}

export function generateStaticParams() {
  return [];
}

export default function ProposalDetailsPage({ params }: PageProps) {
  const { id } = use(params);

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold text-[#3A5578] mb-6">Proposal Details</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <ProposalContent id={id} />
      </Suspense>
    </div>
  );
}
