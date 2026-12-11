"use client";

import { format } from "date-fns";
import Link from "next/link";
import { ProposalStatusBadge } from "./ProposalStatusBadge";
import { ErrorAlert, DashboardSkeleton } from "@/shared/components";
import { useProposals } from "../hooks";
import { ROUTES } from "@/constants";
import type { ListProposalsParams } from "../types";

interface ProposalsListProps {
  params?: ListProposalsParams;
}

export function ProposalsList({ params }: ProposalsListProps) {
  const { data, isLoading, error } = useProposals(params);

  if (isLoading) return <DashboardSkeleton />;
  if (error) return <ErrorAlert error={error} />;

  const proposals = data?.data || [];

  if (proposals.length === 0) {
    return (
      <div className="bg-white border border-[#E2E8F0] p-8 text-center">
        <p className="text-gray-600">No proposals found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {proposals.map((proposal) => (
        <Link
          key={proposal.id}
          href={ROUTES.PROPOSALS.DETAILS(proposal.id)}
          className="block bg-white border border-[#E2E8F0] p-6 hover:border-[#48B5E8] transition-colors"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-[#3A5578] mb-1">
                {proposal.student.firstName} {proposal.student.lastName}
              </h3>
              <p className="text-sm text-gray-600 mb-2">ID: {proposal.student.studentId}</p>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span>Submitted: {format(new Date(proposal.submittedAt), "PP")}</span>
                {proposal.currentVersion && (
                  <span>Version: {proposal.currentVersion.versionNumber}</span>
                )}
              </div>
            </div>
            <ProposalStatusBadge status={proposal.status} />
          </div>
        </Link>
      ))}
    </div>
  );
}
