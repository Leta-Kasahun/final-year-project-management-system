"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { FileText, Upload } from "lucide-react";
import { cn } from "@/lib";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import { notify } from "@/shared/utils";
import {
  useSubmitProposal,
  useSubmitRevision,
  useUpdateProposalFile,
} from "../hooks";
import { validateProposalPdfFile } from "../schemas";

interface ProposalSubmissionFormProps {
  mode: "create" | "replace" | "revision";
  proposalId?: string;
  approvedTitleId?: string;
  onSuccess?: () => void;
}

export function ProposalSubmissionForm({
  mode,
  proposalId,
  approvedTitleId,
  onSuccess,
}: ProposalSubmissionFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const submitProposal = useSubmitProposal();
  const updateProposalFile = useUpdateProposalFile();
  const submitRevision = useSubmitRevision();

  const isPending =
    submitProposal.isPending ||
    updateProposalFile.isPending ||
    submitRevision.isPending;

  const mutationError =
    submitProposal.error ?? updateProposalFile.error ?? submitRevision.error;

  const handleFileSelect = (file: File | null) => {
    if (!file) {
      setDocumentFile(null);
      setFileError(null);
      return;
    }
    const validationError = validateProposalPdfFile(file);
    if (validationError) {
      setFileError(validationError);
      setDocumentFile(null);
      return;
    }
    setFileError(null);
    setDocumentFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleFileSelect(dropped);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateProposalPdfFile(documentFile);
    if (validationError || !documentFile) {
      setFileError(validationError ?? "Please select a PDF file.");
      return;
    }

    try {
      if (mode === "create") {
        await submitProposal.mutateAsync({
          document: documentFile,
          submitMode: "DRAFT",
          ...(approvedTitleId ? { approvedTitleId } : {}),
        });
        notify.success("Proposal uploaded as draft.");
      } else if (mode === "replace" && proposalId) {
        await updateProposalFile.mutateAsync({
          proposalId,
          document: documentFile,
        });
        notify.success("Proposal PDF updated.");
      } else if (mode === "revision" && proposalId) {
        await submitRevision.mutateAsync({
          proposalId,
          document: documentFile,
        });
        notify.success("Revision uploaded for review.");
      }
      setDocumentFile(null);
      onSuccess?.();
    } catch (error) {
      notify.error(error);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 pt-2" noValidate>
      <ErrorAlert
        error={mutationError ?? fileError}
        title="Upload failed"
        onDismiss={() => {
          setFileError(null);
          submitProposal.reset();
          updateProposalFile.reset();
          submitRevision.reset();
        }}
      />

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-6 text-center transition-colors",
          isDragging
            ? "border-[#48B5E8] bg-[#EAF7FE]"
            : "border-[#E2E8F0] bg-[#F2F2F2]/40 hover:border-[#48B5E8] hover:bg-[#F0F9FF]",
        )}
      >
        <div className="flex size-10 items-center justify-center border border-[#E2E8F0] bg-white text-[#48B5E8]">
          {documentFile ? (
            <FileText className="size-5" />
          ) : (
            <Upload className="size-5" />
          )}
        </div>

        {documentFile ? (
          <p className="text-sm font-medium text-[#0F172A]">
            {documentFile.name}
          </p>
        ) : (
          <p className="text-sm font-medium text-[#0F172A]">
            Drop PDF file here or click to browse
          </p>
        )}
        <p className="text-xs text-[#64748B]">.pdf (max 10 MB)</p>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
        />
      </div>

      <LoadingButton
        type="submit"
        isLoading={isPending}
        loadingText="Uploading..."
        className="h-10 w-full rounded-none bg-[#3A5578] text-white hover:bg-[#2D4565] cursor-pointer"
      >
        <Upload className="size-4" />
        <span>
          {mode === "revision"
            ? "Upload Revision"
            : mode === "replace"
              ? "Upload Replacement"
              : "Upload"}
        </span>
      </LoadingButton>
    </form>
  );
}
