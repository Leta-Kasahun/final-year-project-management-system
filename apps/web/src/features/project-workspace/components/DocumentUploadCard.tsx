"use client";

import { Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { useWorkspaceUploadController } from "../hooks";
import type { DocumentType, ProjectDocumentItem } from "../types";
import { DocumentStatusBadge } from "./DocumentStatusBadge";
import { DocumentVersionHistoryList } from "./DocumentVersionHistoryList";

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  SRS: "Software Requirements Specification (SRS)",
};

interface DocumentUploadCardProps {
  groupId: string;
  type: DocumentType;
  document: ProjectDocumentItem | null;
  canUpload: boolean;
}

export function DocumentUploadCard({ groupId, type, document, canUpload }: DocumentUploadCardProps) {
  const ctrl = useWorkspaceUploadController();
  return (
    <div className="border border-[#E2E8F0] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-6 py-4">
        <h2 className="text-base font-semibold text-[#0F172A]">{DOCUMENT_TYPE_LABELS[type]}</h2>
        {document ? <DocumentStatusBadge status={document.status} /> : <span className="border border-[#E2E8F0] px-2 py-0.5 text-xs text-[#64748B]">Not Submitted</span>}
      </div>
      <div className="space-y-4 p-6">
        {document ? (
          <p className="text-sm text-[#334155]">
            <span className="font-medium">{document.versions.length} version{document.versions.length !== 1 ? "s" : ""}</span>{" "}submitted.
            {document.submittedAt ? ` First submitted ${new Date(document.submittedAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}.` : ""}
          </p>
        ) : (
          <p className="text-sm text-[#64748B]">No document has been submitted yet.</p>
        )}
        {canUpload ? (
          <div className="space-y-3 border border-[#E2E8F0] bg-[#F2F2F2] p-4">
            <p className="text-sm font-medium text-[#0F172A]">{document ? "Upload New Version" : "Submit Document"}</p>
            {ctrl.fileError ? <ErrorAlert error={new Error(ctrl.fileError)} title="File validation error" /> : null}
            <FormField label="PDF File" htmlFor={`file-${type}`} required>
              <Input id={`file-${type}`} type="file" accept=".pdf,application/pdf" className="h-10 cursor-pointer rounded-none border-[#E2E8F0] text-sm" onChange={(e) => ctrl.handleFileChange(e.target.files?.[0] ?? null)} />
            </FormField>
            <FormField label="Version Note (optional)" htmlFor={`note-${type}`} hint="Briefly describe what changed in this version.">
              <textarea
                id={`note-${type}`}
                value={ctrl.note}
                onChange={(e) => ctrl.handleNoteChange(e.target.value)}
                placeholder="e.g. Added use case diagrams and updated requirements section"
                className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-1 focus:ring-[#48B5E8]"
                rows={2}
                maxLength={500}
              />
            </FormField>
            <LoadingButton isLoading={ctrl.isPending} loadingText="Uploading..." onClick={() => void ctrl.handleUpload(groupId, type)} disabled={!ctrl.selectedFile} className="bg-[#48B5E8] text-white hover:bg-[#279FD8]">
              <Upload className="mr-2 size-4" />{document ? "Upload New Version" : "Submit Document"}
            </LoadingButton>
          </div>
        ) : (
          <div className="border border-[#E2E8F0] bg-[#F2F2F2] p-3 text-sm text-[#64748B]">
            {document ? "Only the group leader can upload new versions." : "Only the group leader can submit documents. Your group's proposal must be approved first."}
          </div>
        )}
        {document && document.versions.length > 0 ? (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">Version History</h3>
            <DocumentVersionHistoryList versions={document.versions} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
