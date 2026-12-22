"use client";

import { useState } from "react";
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
  DataPagination,
  RowActionMenu,
  SearchHighlight,
  type RowActionItem,
} from "@/shared/components";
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
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const totalPages = Math.max(1, Math.ceil(documents.length / limit));
  const safePage = Math.min(page, totalPages);
  const visibleDocuments = documents.slice(
    (safePage - 1) * limit,
    safePage * limit,
  );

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
            visibleDocuments.map((doc) => {
              const isDraft = doc.status === "DRAFT";
              return (
                <TableRow
                  key={doc.id}
                  className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                >
                  <TableCell className="font-medium text-[#0F172A]">
                    <div
                      className="max-w-[18rem] truncate"
                      title={
                        doc.currentVersion?.fileName ??
                        "Software Requirements Specification (SRS)"
                      }
                    >
                      <SearchHighlight
                        text={
                          doc.currentVersion?.fileName ??
                          "Software Requirements Specification (SRS)"
                        }
                        query={searchQuery}
                      />
                    </div>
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
                    <RowActionMenu
                      ariaLabel="Workspace document actions"
                      items={[
                        ...(doc.currentVersion
                          ? [
                              {
                                label: "View PDF",
                                icon: <FileText className="size-4" />,
                                onClick: () => onPreviewPdf(doc),
                              },
                              {
                                label: "Download PDF",
                                icon: <Download className="size-4" />,
                                onClick: () => onDownloadPdf(doc),
                              },
                            ]
                          : []),
                        {
                          label: "Version History",
                          icon: <History className="size-4" />,
                          onClick: () => onOpenHistory(doc),
                        },
                        ...(isLeader && canUpload && isDraft
                          ? [
                              {
                                label: "Submit for Review",
                                icon: <Send className="size-4" />,
                                onClick: () => onSubmitDraft(doc),
                              },
                              {
                                label: "Replace Draft PDF",
                                icon: <Upload className="size-4" />,
                                onClick: () => onReplaceDraft(doc),
                              },
                              {
                                label: "Delete",
                                icon: <Trash2 className="size-4" />,
                                variant: "destructive" as const,
                                separatorBefore: true,
                                onClick: () => onDeleteDraft(doc),
                              },
                            ]
                          : []),
                        ...(isLeader && canUpload && !isDraft
                          ? [
                              {
                                label: "Upload New Version",
                                icon: <FileUp className="size-4" />,
                                onClick: () => onUploadVersion(doc),
                              },
                            ]
                          : []),
                      ] satisfies RowActionItem[]}
                    />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {documents.length > 0 ? (
        <DataPagination
          pagination={{
            page: safePage,
            limit,
            total: documents.length,
            totalPages,
          }}
          label="documents"
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      ) : null}
    </div>
  );
}
