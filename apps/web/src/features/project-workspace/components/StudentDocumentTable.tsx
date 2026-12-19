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
import { SearchHighlight } from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import type { ProjectDocumentItem } from "../types";
import { DocumentStatusBadge } from "./DocumentStatusBadge";

interface StudentDocumentTableProps {
  documents: readonly ProjectDocumentItem[];
  isLeader: boolean;
  canUpload: boolean;
  searchQuery: string;
  onPreviewPdf: (doc: ProjectDocumentItem) => void;
  onDownloadPdf: (doc: ProjectDocumentItem) => void;
  onOpenHistory: (doc: ProjectDocumentItem) => void;
  onSubmitDraft: (doc: ProjectDocumentItem) => void;
  onReplaceDraft: (doc: ProjectDocumentItem) => void;
  onUploadVersion: (doc: ProjectDocumentItem) => void;
  onDeleteDraft: (doc: ProjectDocumentItem) => void;
}

export function StudentDocumentTable({
  documents,
  isLeader,
  canUpload,
  searchQuery,
  onPreviewPdf,
  onDownloadPdf,
  onOpenHistory,
  onSubmitDraft,
  onReplaceDraft,
  onUploadVersion,
  onDeleteDraft,
}: StudentDocumentTableProps) {
  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead className="font-semibold text-[#0F172A]">
              Document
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
            <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {documents.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={5}
                className="py-10 text-center text-sm text-[#64748B]"
              >
                No SRS document uploaded yet.
              </TableCell>
            </TableRow>
          ) : (
            documents.map((doc) => {
              const isDraft = doc.status === "DRAFT";
              return (
                <TableRow
                  key={doc.id}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="max-w-xs font-medium text-[#0F172A]">
                    <SearchHighlight
                      text={
                        doc.currentVersion?.fileName ??
                        "Software Requirements Specification (SRS)"
                      }
                      query={searchQuery}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-sm text-[#334155]">
                    {doc.currentVersion
                      ? `v${doc.currentVersion.versionNumber}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <DocumentStatusBadge status={doc.status} />
                  </TableCell>
                  <TableCell className="text-sm text-[#64748B]">
                    {formatDisplayDate(doc.submittedAt) || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <button
                            type="button"
                            aria-label="Workspace document actions"
                            className="inline-flex size-8 items-center justify-center text-[#334155] hover:bg-[#EAF7FE] hover:text-[#0F172A] cursor-pointer"
                          >
                            <MoreVertical className="size-4" />
                          </button>
                        }
                      />
                      <DropdownMenuContent
                        align="end"
                        className="w-52 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
                      >
                        {doc.currentVersion ? (
                          <>
                            <DropdownMenuItem
                              onClick={() => onPreviewPdf(doc)}
                              className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                            >
                              <FileText className="size-4 text-[#3A5578]" />
                              <span>View PDF</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onDownloadPdf(doc)}
                              className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                            >
                              <Download className="size-4 text-[#3A5578]" />
                              <span>Download PDF</span>
                            </DropdownMenuItem>
                          </>
                        ) : null}

                        <DropdownMenuItem
                          onClick={() => onOpenHistory(doc)}
                          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                        >
                          <History className="size-4 text-[#3A5578]" />
                          <span>Version History</span>
                        </DropdownMenuItem>

                        {isLeader && canUpload && isDraft ? (
                          <>
                            <DropdownMenuItem
                              onClick={() => onSubmitDraft(doc)}
                              className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                            >
                              <Send className="size-4 text-[#3A5578]" />
                              <span>Submit for Review</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onReplaceDraft(doc)}
                              className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                            >
                              <Upload className="size-4 text-[#3A5578]" />
                              <span>Replace Draft PDF</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => onDeleteDraft(doc)}
                              className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm"
                            >
                              <Trash2 className="size-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </>
                        ) : null}

                        {isLeader && canUpload && !isDraft ? (
                          <DropdownMenuItem
                            onClick={() => onUploadVersion(doc)}
                            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
                          >
                            <FileUp className="size-4 text-[#3A5578]" />
                            <span>Upload New Version</span>
                          </DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
