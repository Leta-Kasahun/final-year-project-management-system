"use client";

import { useState } from "react";
import { USER_ROLES } from "@/constants";
import { useDebounce } from "@/hooks";
import {
  AccessRestrictedState,
  DashboardSkeleton,
  FilterMenu,
  PageHeader,
  TableToolbar,
} from "@/shared/components";
import { notify, triggerBlobDownload } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { useProposals } from "../hooks";
import { proposalService } from "../services";
import type {
  ProposalDto,
  ProposalStatus,
  ProposalVersionDto,
} from "../types";
import { ProposalHistoryDialog } from "./ProposalHistoryDialog";
import { ProposalPdfViewerDialog } from "./ProposalPdfViewerDialog";
import { ProposalReviewDialog } from "./ProposalReviewDialog";
import { ProposalsTable } from "./ProposalsTable";

const ALL_STATUSES_VALUE = "ALL";

const STATUS_FILTER_OPTIONS = [
  { label: "All Statuses", value: ALL_STATUSES_VALUE },
  { label: "Pending Review", value: "PENDING_REVIEW" },
  { label: "Revision Requested", value: "REVISION_REQUESTED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

const ALLOWED_ROLES = new Set<string>([
  USER_ROLES.PROPOSAL_COMMITTEE,
  USER_ROLES.ADVISOR,
  USER_ROLES.DEPARTMENT_HEAD,
  USER_ROLES.SUPER_ADMIN,
]);

export function ProposalsWorkspace() {
  const user = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES_VALUE);
  const [sortBy, setSortBy] = useState<
    "submittedAt" | "lastReviewedAt" | "approvedAt"
  >("submittedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [activeProposalId, setActiveProposalId] = useState<string | null>(null);
  const [historyProposalId, setHistoryProposalId] = useState<string | null>(null);
  const [previewVersion, setPreviewVersion] = useState<ProposalVersionDto | null>(
    null,
  );

  const debouncedSearch = useDebounce(search, 300);
  const isAuthorized = Boolean(user && ALLOWED_ROLES.has(user.role));
  const canReview =
    user?.role === USER_ROLES.PROPOSAL_COMMITTEE ||
    user?.role === USER_ROLES.ADVISOR ||
    user?.role === USER_ROLES.SUPER_ADMIN;

  const hasActiveFilters =
    Boolean(debouncedSearch) || statusFilter !== ALL_STATUSES_VALUE;

  const proposalsQuery = useProposals(
    {
      page,
      limit,
      sortBy,
      sortOrder,
      ...(statusFilter !== ALL_STATUSES_VALUE
        ? { status: statusFilter as ProposalStatus }
        : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    },
    isAuthorized,
  );

  const handleSort = (field: string) => {
    const validField = field as "submittedAt" | "lastReviewedAt" | "approvedAt";
    if (sortBy === validField) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(validField);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter(ALL_STATUSES_VALUE);
    setPage(1);
  };

  const handleDownloadPdf = async (proposal: ProposalDto) => {
    if (!proposal.currentVersion) return;
    try {
      const blob = await proposalService.fetchVersionFileBlob(
        proposal.currentVersion.id,
        true,
      );
      triggerBlobDownload(blob, proposal.currentVersion.fileName);
    } catch (error) {
      notify.error(error);
    }
  };

  if (!user) return <DashboardSkeleton />;

  if (!isAuthorized) {
    return (
      <AccessRestrictedState description="Proposal access is limited to Proposal Committee, Advisors, and Department Head." />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={canReview ? "Proposal Review" : "Proposals"}
        description="Inspect submitted project proposals, review uploaded PDFs, and record committee decisions."
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search proposals..."
        filters={
          <FilterMenu
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={STATUS_FILTER_OPTIONS}
            label="Status"
            ariaLabel="Filter by status"
            searchPlaceholder="Filter status..."
          />
        }
      />

      <ProposalsTable
        proposals={proposalsQuery.data?.data ?? []}
        pagination={proposalsQuery.data?.pagination}
        isLoading={proposalsQuery.isLoading}
        error={proposalsQuery.error}
        searchQuery={debouncedSearch}
        hasActiveFilters={hasActiveFilters}
        sortBy={sortBy}
        sortOrder={sortOrder}
        canReview={canReview}
        onSort={handleSort}
        onResetFilters={resetFilters}
        onPageChange={setPage}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        onInspect={(p) => setActiveProposalId(p.id)}
        onOpenHistory={(p) => setHistoryProposalId(p.id)}
        onPreviewPdf={(p) => setPreviewVersion(p.currentVersion ?? null)}
        onDownloadPdf={(p) => void handleDownloadPdf(p)}
      />

      <ProposalReviewDialog
        proposalId={activeProposalId}
        canReview={canReview}
        onClose={() => setActiveProposalId(null)}
      />

      <ProposalHistoryDialog
        proposalId={historyProposalId}
        onClose={() => setHistoryProposalId(null)}
      />

      <ProposalPdfViewerDialog
        version={previewVersion}
        onClose={() => setPreviewVersion(null)}
      />
    </div>
  );
}
