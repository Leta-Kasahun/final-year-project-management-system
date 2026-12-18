"use client";

import { useState } from "react";
import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, LoadingButton } from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import {
  useSubmitProposal,
  useSubmitRevision,
  useUpdateProposalFile,
} from "../hooks";
import { validateProposalPdfFile } from "../schemas";
import type { ProposalSubmitMode } from "../types";

interface ProposalSubmissionFormProps {
  mode: "create" | "replace" | "revision";
  proposalId?: string;
  approvedTitleId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function ProposalSubmissionForm({
  mode,
  proposalId,
  approvedTitleId,
  onSuccess,
  onCancel,
}: ProposalSubmissionFormProps) {
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitMode, setSubmitMode] = useState<ProposalSubmitMode>("SUBMIT");

  const submitProposal = useSubmitProposal();
  const updateProposalFile = useUpdateProposalFile();
  const submitRevision = useSubmitRevision();

  const isPending =
    submitProposal.isPending ||
    updateProposalFile.isPending ||
    submitRevision.isPending;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    const error = validateProposalPdfFile(file);
    if (error) {
      setFileError(error);
      setDocumentFile(null);
      return;
    }
    setFileError(null);
    setDocumentFile(file);
  };

  const executeSubmit = async (chosenMode: ProposalSubmitMode) => {
    const validationError = validateProposalPdfFile(documentFile);
    if (validationError || !documentFile) {
      setFileError(validationError ?? "Please select a PDF file.");
      return;
    }

    try {
      if (mode === "create") {
        await submitProposal.mutateAsync({
          document: documentFile,
          submitMode: chosenMode,
          ...(approvedTitleId ? { approvedTitleId } : {}),
        });
        notify.success(
          chosenMode === "DRAFT"
            ? "Proposal draft saved."
            : "Proposal submitted for review.",
        );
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
        notify.success("Revised proposal uploaded for review.");
      }
      setDocumentFile(null);
      onSuccess?.();
    } catch (error) {
      notify.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void executeSubmit(submitMode);
      }}
      className="space-y-4 border border-[#E2E8F0] bg-white p-6"
    >
      <FormField
        label={
          mode === "revision"
            ? "Revised Proposal Document (PDF, max 10 MB)"
            : mode === "replace"
              ? "Replacement Proposal Document (PDF, max 10 MB)"
              : "Proposal Document (PDF, max 10 MB)"
        }
        htmlFor={`proposal-pdf-${mode}`}
        error={fileError ?? undefined}
        required
      >
        <Input
          id={`proposal-pdf-${mode}`}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          className="h-10 rounded-none border-[#E2E8F0] bg-white text-sm file:mr-3 file:border-0 file:bg-[#EAF0F6] file:px-3 file:py-1 file:text-xs file:font-medium file:text-[#3A5578]"
        />
      </FormField>

      {documentFile ? (
        <p className="text-xs text-[#64748B]">
          Selected: <span className="font-medium text-[#0F172A]">{documentFile.name}</span>{" "}
          ({(documentFile.size / (1024 * 1024)).toFixed(2)} MB)
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {mode === "create" ? (
          <>
            <LoadingButton
              type="submit"
              isLoading={isPending && submitMode === "SUBMIT"}
              onClick={() => setSubmitMode("SUBMIT")}
              className="h-10 rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8] cursor-pointer"
            >
              <FileUp className="size-4" />
              <span>Submit Proposal</span>
            </LoadingButton>
            <LoadingButton
              type="submit"
              variant="outline"
              isLoading={isPending && submitMode === "DRAFT"}
              onClick={() => setSubmitMode("DRAFT")}
              className="h-10 rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
            >
              <span>Save as Draft</span>
            </LoadingButton>
          </>
        ) : (
          <>
            <LoadingButton
              type="submit"
              isLoading={isPending}
              className="h-10 rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8] cursor-pointer"
            >
              <FileUp className="size-4" />
              <span>
                {mode === "revision" ? "Upload Revised PDF" : "Replace PDF"}
              </span>
            </LoadingButton>
            {onCancel ? (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="h-10 rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F0F9FF] cursor-pointer"
              >
                Cancel
              </Button>
            ) : null}
          </>
        )}
      </div>
    </form>
  );
}
