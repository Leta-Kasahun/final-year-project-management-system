"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { FormField, LoadingButton } from "@/shared/components";
import { notify } from "@/shared/utils";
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
  const [activeDecision, setActiveDecision] = useState<ProposalDecision | null>(
    null,
  );
  const [comments, setComments] = useState("");
  const [requiredCorrections, setRequiredCorrections] = useState("");
  const [correctionError, setCorrectionError] = useState<string | null>(null);
  const submitReview = useSubmitReview();

  const handleDecision = async (decision: ProposalDecision) => {
    const parsed = proposalReviewFormSchema.safeParse({
      decision,
      comments: comments.trim() || undefined,
      requiredCorrections: requiredCorrections.trim() || undefined,
    });

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const msg =
        fieldErrors.requiredCorrections?.[0] ?? "Please check the review fields.";
      setCorrectionError(msg);
      notify.error(msg);
      return;
    }

    setCorrectionError(null);
    setActiveDecision(decision);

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
      notify.success("Review submitted.");
      onSuccess?.();
    } catch (error) {
      notify.error(error);
    } finally {
      setActiveDecision(null);
    }
  };

  return (
    <div className="space-y-3 border border-[#E2E8F0] bg-white p-3.5">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
        <h3 className="text-sm font-semibold text-[#0F172A]">
          Review Decision
        </h3>
        <span className="font-mono text-xs text-[#64748B]">
          v{currentVersion.versionNumber}
        </span>
      </div>

      <FormField label="Comments" htmlFor="proposal-review-comments">
        <textarea
          id="proposal-review-comments"
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Optional feedback..."
          rows={3}
          className="w-full rounded-none border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
        />
      </FormField>

      <FormField
        label="Required Corrections (required for revision)"
        htmlFor="proposal-review-corrections"
        error={correctionError ?? undefined}
      >
        <textarea
          id="proposal-review-corrections"
          value={requiredCorrections}
          onChange={(e) => {
            setRequiredCorrections(e.target.value);
            if (correctionError) setCorrectionError(null);
          }}
          placeholder="Specify required corrections if requesting revision..."
          rows={3}
          className="w-full rounded-none border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
        />
      </FormField>

      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
        <LoadingButton
          type="button"
          isLoading={submitReview.isPending && activeDecision === "APPROVE"}
          disabled={submitReview.isPending}
          onClick={() => void handleDecision("APPROVE")}
          className="h-9 whitespace-nowrap rounded-none bg-[#10B981] px-3 text-xs font-medium text-white hover:bg-[#059669] cursor-pointer"
        >
          <CheckCircle2 className="size-3.5 shrink-0" />
          <span>Approve</span>
        </LoadingButton>

        <LoadingButton
          type="button"
          isLoading={
            submitReview.isPending && activeDecision === "REQUEST_REVISION"
          }
          disabled={submitReview.isPending}
          onClick={() => void handleDecision("REQUEST_REVISION")}
          className="h-9 whitespace-nowrap rounded-none bg-[#3A5578] px-3 text-xs font-medium text-white hover:bg-[#2D4565] cursor-pointer"
        >
          <RotateCcw className="size-3.5 shrink-0" />
          <span>Request Revision</span>
        </LoadingButton>

        <LoadingButton
          type="button"
          isLoading={submitReview.isPending && activeDecision === "REJECT"}
          disabled={submitReview.isPending}
          onClick={() => void handleDecision("REJECT")}
          className="h-9 whitespace-nowrap rounded-none bg-[#DC2626] px-3 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
        >
          <XCircle className="size-3.5 shrink-0" />
          <span>Reject</span>
        </LoadingButton>
      </div>
    </div>
  );
}
