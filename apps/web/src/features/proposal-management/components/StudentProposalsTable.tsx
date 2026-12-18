"use client";

import {
  Download,
  FileText,
  FileUp,
  History,
  MoreVertical,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  SearchHighlight,
  TableSkeleton,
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
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          aria-label="Proposal actions"
                          className="inline-flex size-8 items-center justify-center text-[#334155] hover:bg-[#EAF7FE] hover:text-[#0F172A] cursor-pointer"
                        >
                          <MoreVertical className="size-4" />
                        </button>
                      }
                    />
                    <DropdownMenuContent
                      align="end"
                      className="w-48 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
                    >
                      {proposal.currentVersion ? (
                        <>
                          <DropdownMenuItem
                            onClick={() => onPreviewPdf(proposal)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                          >
                            <FileText className="size-4 text-[#3A5578]" />
                            <span>View PDF</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onDownloadPdf(proposal)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                          >
                            <Download className="size-4 text-[#3A5578]" />
                            <span>Download PDF</span>
                          </DropdownMenuItem>
                        </>
                      ) : null}

                      <DropdownMenuItem
                        onClick={() => onOpenHistory(proposal)}
                        className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                      >
                        <History className="size-4 text-[#3A5578]" />
                        <span>Review History</span>
                      </DropdownMenuItem>

                      {isLeader && proposal.canSubmitDraft ? (
                        <DropdownMenuItem
                          onClick={() => onSubmitDraft(proposal)}
                          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                        >
                          <Send className="size-4 text-[#3A5578]" />
                          <span>Submit for Approval</span>
                        </DropdownMenuItem>
                      ) : null}

                      {isLeader && proposal.canUpdateFile ? (
                        <DropdownMenuItem
                          onClick={() => onReplaceFile(proposal)}
                          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                        >
                          <Upload className="size-4 text-[#3A5578]" />
                          <span>Replace PDF</span>
                        </DropdownMenuItem>
                      ) : null}

                      {isLeader && proposal.status === "REVISION_REQUESTED" ? (
                        <DropdownMenuItem
                          onClick={() => onUploadRevision(proposal)}
                          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                        >
                          <FileUp className="size-4 text-[#3A5578]" />
                          <span>Upload Revision</span>
                        </DropdownMenuItem>
                      ) : null}

                      {isLeader && proposal.canDelete ? (
                        <>
                          <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => onDelete(proposal)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm"
                          >
                            <Trash2 className="size-4" />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </>
                      ) : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
