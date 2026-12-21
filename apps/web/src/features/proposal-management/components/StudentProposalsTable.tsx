"use client";

import {
  Download,
  FileText,
  FileUp,
  History,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ErrorAlert,
  RowActionMenu,
  SearchHighlight,
  TableSkeleton,
  type RowActionItem,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type { ProposalDto } from "../types";
import { ProposalStatusBadge } from "./ProposalStatusBadge";

interface StudentProposalsTableProps {
  proposals: readonly ProposalDto[];
  isLoading: boolean;
  error: unknown;
  isLeader: boolean;
  searchQuery: string;
  onPreviewPdf: (proposal: ProposalDto) => void;
  onDownloadPdf: (proposal: ProposalDto) => void;
  onOpenHistory: (proposal: ProposalDto) => void;
  onSubmitDraft: (proposal: ProposalDto) => void;
  onReplaceFile: (proposal: ProposalDto) => void;
  onUploadRevision: (proposal: ProposalDto) => void;
  onDelete: (proposal: ProposalDto) => void;
}

export function StudentProposalsTable({
  proposals,
  isLoading,
  error,
  isLeader,
  searchQuery,
  onPreviewPdf,
  onDownloadPdf,
  onOpenHistory,
  onSubmitDraft,
  onReplaceFile,
  onUploadRevision,
  onDelete,
}: StudentProposalsTableProps) {
  if (isLoading) return <TableSkeleton rows={4} />;
  if (error) return <ErrorAlert error={error} title="Unable to load proposal" />;

  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead className="font-semibold text-[#0F172A]">
              Project Title
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Version
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Status
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Submitted
            </TableHead>
            <TableHead className="font-semibold text-[#0F172A]">
              Reviewed
            </TableHead>
            <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {proposals.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                No proposal submitted yet.
              </TableCell>
            </TableRow>
          ) : (
            proposals.map((proposal) => (
              <TableRow
                key={proposal.id}
                className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
              >
                <TableCell className="max-w-xs font-medium text-[#0F172A]">
                  <SearchHighlight
                    text={proposal.approvedTitle?.title ?? "Project Proposal"}
                    query={searchQuery}
                  />
                </TableCell>
                <TableCell className="font-mono text-sm text-[#334155]">
                  {proposal.currentVersion
                    ? `v${proposal.currentVersion.versionNumber}`
                    : "—"}
                </TableCell>
                <TableCell>
                  <ProposalStatusBadge status={proposal.status} />
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {formatDisplayDate(proposal.submittedAt) || "—"}
                </TableCell>
                <TableCell className="text-sm text-[#64748B]">
                  {proposal.lastReviewedAt
                    ? formatDisplayDate(proposal.lastReviewedAt)
                    : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <RowActionMenu
                    ariaLabel="Proposal actions"
                    items={[
                      ...(proposal.currentVersion
                        ? [
                            {
                              label: "View PDF",
                              icon: <FileText className="size-4" />,
                              onClick: () => onPreviewPdf(proposal),
                            },
                            {
                              label: "Download PDF",
                              icon: <Download className="size-4" />,
                              onClick: () => onDownloadPdf(proposal),
                            },
                          ]
                        : []),
                      {
                        label: "Review History",
                        icon: <History className="size-4" />,
                        onClick: () => onOpenHistory(proposal),
                      },
                      ...(isLeader && proposal.canSubmitDraft
                        ? [
                            {
                              label: "Submit for Approval",
                              icon: <Send className="size-4" />,
                              onClick: () => onSubmitDraft(proposal),
                            },
                          ]
                        : []),
                      ...(isLeader && proposal.canUpdateFile
                        ? [
                            {
                              label: "Replace PDF",
                              icon: <Upload className="size-4" />,
                              onClick: () => onReplaceFile(proposal),
                            },
                          ]
                        : []),
                      ...(isLeader && proposal.status === "REVISION_REQUESTED"
                        ? [
                            {
                              label: "Upload Revision",
                              icon: <FileUp className="size-4" />,
                              onClick: () => onUploadRevision(proposal),
                            },
                          ]
                        : []),
                      ...(isLeader && proposal.canDelete
                        ? [
                            {
                              label: "Delete",
                              icon: <Trash2 className="size-4" />,
                              variant: "destructive" as const,
                              separatorBefore: true,
                              onClick: () => onDelete(proposal),
                            },
                          ]
                        : []),
                    ] satisfies RowActionItem[]}
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
