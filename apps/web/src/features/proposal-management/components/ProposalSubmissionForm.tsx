"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoadingButton } from "@/shared/components";
import { notify } from "@/shared/utils";
import { useSubmitProposal } from "../hooks";
import { ROUTES } from "@/constants";

export function ProposalSubmissionForm() {
  const router = useRouter();
  const [document, setDocument] = useState<File | null>(null);
  const submitProposal = useSubmitProposal();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!document) {
      notify.error("Please select a proposal document");
      return;
    }

    try {
      await submitProposal.mutateAsync({ document });
      notify.success("Proposal submitted successfully");
      router.push(ROUTES.PROPOSALS.MY_PROPOSAL);
    } catch {
      notify.error("Failed to submit proposal");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        notify.error("Only PDF files are allowed");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        notify.error("File size must be less than 10MB");
        return;
      }
      setDocument(file);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="document" className="block text-sm font-medium mb-2">
          Proposal Document (PDF)
        </label>
        <input
          type="file"
          id="document"
          accept=".pdf"
          onChange={handleFileChange}
          className="block w-full text-sm border border-[#E2E8F0] p-2"
          required
        />
        {document && (
          <p className="text-sm text-gray-600 mt-1">
            Selected: {document.name} ({(document.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}
      </div>

      <LoadingButton
        type="submit"
        isLoading={submitProposal.isPending}
        className="bg-[#48B5E8] hover:bg-[#279FD8] text-white px-6 py-2"
      >
        Submit Proposal
      </LoadingButton>
    </form>
  );
}
