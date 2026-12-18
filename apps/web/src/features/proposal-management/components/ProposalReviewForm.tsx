"use client";

import { useState } from "react";
import { FormField, LoadingButton } from "@/shared/components";
import { notify } from "@/shared/utils";
import { useSubmitReview } from "../hooks";
import type { ProposalDecision, ProposalVersionDto } from "../types";

interface ProposalReviewFormProps {
  proposalId: string;
  currentVersion: ProposalVersionDto;
  onSuccess?: () => void;
}

export function ProposalReviewForm({
  proposalId,
  currentVersion,
  onSuccess,
}: ProposalReviewFormProps) {
  const [decision, setDecision] = useState<ProposalDecision>("APPROVE");
  const [comments, setComments] = useState("");
  const [requiredCorrections, setRequiredCorrections] = useState("");
  const submitReview = useSubmitReview();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (decision === "REQUEST_REVISION" && !requiredCorrections.trim()) {
      notify.error("Required corrections must be provided when requesting revision");
      return;
    }

    try {
      await submitReview.mutateAsync({
        proposalId,
        input: {
          versionId: currentVersion.id,
          decision,
          comments: comments.trim() || undefined,
          requiredCorrections: requiredCorrections.trim() || undefined,
        },
      });
      notify.success("Review submitted successfully");
      onSuccess?.();
    } catch {
      notify.error("Failed to submit review");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white border border-[#E2E8F0] p-6">
      <h3 className="text-lg font-semibold text-[#3A5578]">Submit Review</h3>

      <div>
        <label className="block text-sm font-medium mb-2">Decision</label>
        <select
          value={decision}
          onChange={(e) => setDecision(e.target.value as ProposalDecision)}
          className="w-full border border-[#E2E8F0] p-2"
          required
        >
          <option value="APPROVE">Approve</option>
          <option value="REJECT">Reject</option>
          <option value="REQUEST_REVISION">Request Revision</option>
        </select>
      </div>

      <FormField label="Comments (Optional)" htmlFor="comments">
        <textarea
          id="comments"
          value={comments}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setComments(e.target.value)}
          placeholder="Add any comments or feedback..."
          rows={4}
          className="w-full border border-[#E2E8F0] p-2"
        />
      </FormField>

      {decision === "REQUEST_REVISION" && (
        <FormField label="Required Corrections" htmlFor="requiredCorrections" required>
          <textarea
            id="requiredCorrections"
            value={requiredCorrections}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRequiredCorrections(e.target.value)}
            placeholder="Specify the corrections required..."
            rows={4}
            className="w-full border border-[#E2E8F0] p-2"
            required
          />
        </FormField>
      )}

      <LoadingButton
        type="submit"
        isLoading={submitReview.isPending}
        className="bg-[#48B5E8] hover:bg-[#279FD8] text-white px-6 py-2"
      >
        Submit Review
      </LoadingButton>
    </form>
  );
}
