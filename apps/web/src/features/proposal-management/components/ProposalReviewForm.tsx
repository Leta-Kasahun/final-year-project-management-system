"use client";

import { useState } from "react";
import { FormField, LoadingButton } from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { useSubmitReview } from "../hooks";
import { proposalReviewFormSchema } from "../schemas";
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
  const [correctionError, setCorrectionError] = useState<string | null>(null);
  const submitReview = useSubmitReview();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = proposalReviewFormSchema.safeParse({
      decision,
      comments: comments.trim() || undefined,
      requiredCorrections: requiredCorrections.trim() || undefined,
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setCorrectionError(fieldErrors.requiredCorrections?.[0] ?? null);
      notify.error(
        fieldErrors.requiredCorrections?.[0] ?? "Please check the review fields.",
      );
      return;
    }

    setCorrectionError(null);

    try {
      await submitReview.mutateAsync({
        proposalId,
        input: {
          versionId: currentVersion.id,
          decision: parsed.data.decision,
          ...(parsed.data.comments ? { comments: parsed.data.comments } : {}),
          ...(parsed.data.requiredCorrections
            ? { requiredCorrections: parsed.data.requiredCorrections }
            : {}),
        },
      });
      notify.success("Proposal review recorded.");
      onSuccess?.();
    } catch (error) {
      notify.error(getFriendlyErrorMessage(error));
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 border border-[#E2E8F0] bg-white p-5"
    >
      <div className="border-b border-[#E2E8F0] pb-3">
        <h3 className="text-base font-semibold text-[#0F172A]">
          Record Committee Decision (v{currentVersion.versionNumber})
        </h3>
        <p className="text-xs text-[#64748B]">
          Approve to unlock the project workspace, request revision with corrections, or reject.
        </p>
      </div>

      <FormField label="Decision" htmlFor="proposal-review-decision" required>
        <select
          id="proposal-review-decision"
          value={decision}
          onChange={(e) => {
            setDecision(e.target.value as ProposalDecision);
            setCorrectionError(null);
          }}
          className="h-10 w-full rounded-none border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
        >
          <option value="APPROVE">Approve Proposal</option>
          <option value="REQUEST_REVISION">Request Revision</option>
          <option value="REJECT">Reject Proposal</option>
        </select>
      </FormField>

      <FormField label="Comments (Optional)" htmlFor="proposal-review-comments">
        <textarea
          id="proposal-review-comments"
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Provide review feedback for the project group..."
          rows={3}
          className="w-full rounded-none border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
        />
      </FormField>

      {decision === "REQUEST_REVISION" ? (
        <FormField
          label="Required Corrections"
          htmlFor="proposal-review-corrections"
          error={correctionError ?? undefined}
          required
        >
          <textarea
            id="proposal-review-corrections"
            value={requiredCorrections}
            onChange={(e) => {
              setRequiredCorrections(e.target.value);
              if (correctionError) setCorrectionError(null);
            }}
            placeholder="List the specific revisions the group must address..."
            rows={4}
            className="w-full rounded-none border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
            required
          />
        </FormField>
      ) : null}

      <LoadingButton
        type="submit"
        isLoading={submitReview.isPending}
        className="h-10 rounded-none bg-[#48B5E8] px-5 text-white hover:bg-[#279FD8] cursor-pointer"
      >
        Submit Review
      </LoadingButton>
    </form>
  );
}
