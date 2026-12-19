"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { FormField, LoadingButton } from "@/shared/components";
import { notify } from "@/shared/utils";
import { useUpdateDocumentStatus } from "../hooks";
import { updateDocumentStatusSchema } from "../schemas";
import type { DocumentType, ReviewableDocumentStatus } from "../types";

interface DocumentReviewFormProps {
  groupId: string;
  type: DocumentType;
  versionNumber?: number | undefined;
  onSuccess?: () => void;
}

export function DocumentReviewForm({
  groupId,
  type,
  versionNumber,
  onSuccess,
}: DocumentReviewFormProps) {
  const [activeStatus, setActiveStatus] =
    useState<ReviewableDocumentStatus | null>(null);
  const [comments, setComments] = useState("");
  const [requiredCorrections, setRequiredCorrections] = useState("");
  const [correctionError, setCorrectionError] = useState<string | null>(null);
  const updateStatus = useUpdateDocumentStatus();

  const handleAction = async (status: ReviewableDocumentStatus) => {
    const trimmedComments = comments.trim();
    const trimmedCorrections = requiredCorrections.trim();
    const combinedComment =
      status === "REVISION_REQUESTED"
        ? trimmedCorrections || undefined
        : trimmedComments || undefined;

    const parsed = updateDocumentStatusSchema.safeParse({
      status,
      comment: combinedComment,
    });

    if (!parsed.success) {
      const msg =
        parsed.error.issues[0]?.message ?? "Please check the review fields.";
      setCorrectionError(msg);
      notify.error(msg);
      return;
    }

    const finalComment =
      trimmedComments && trimmedCorrections && status === "REVISION_REQUESTED"
        ? `${trimmedComments}\nRequired corrections: ${trimmedCorrections}`
        : parsed.data.comment;

    setCorrectionError(null);
    setActiveStatus(status);

    try {
      await updateStatus.mutateAsync({
        groupId,
        type,
        status: parsed.data.status,
        ...(finalComment ? { comment: finalComment } : {}),
      });
      notify.success("Review submitted.");
      setComments("");
      setRequiredCorrections("");
      onSuccess?.();
    } catch {
      // Handled by hook onError
    } finally {
      setActiveStatus(null);
    }
  };

  return (
    <div className="space-y-3 border border-[#E2E8F0] bg-white p-3.5">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
        <h3 className="text-sm font-semibold text-[#0F172A]">
          Review Decision
        </h3>
        {versionNumber ? (
          <span className="font-mono text-xs text-[#64748B]">
            v{versionNumber}
          </span>
        ) : null}
      </div>

      <FormField label="Comments" htmlFor="srs-review-comments">
        <textarea
          id="srs-review-comments"
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder="Optional feedback..."
          rows={3}
          maxLength={250}
          className="w-full rounded-none border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
        />
      </FormField>

      <FormField
        label="Required Corrections (required for revision)"
        htmlFor="srs-review-corrections"
        error={correctionError ?? undefined}
      >
        <textarea
          id="srs-review-corrections"
          value={requiredCorrections}
          onChange={(e) => {
            setRequiredCorrections(e.target.value);
            if (correctionError) setCorrectionError(null);
          }}
          placeholder="Specify required corrections if requesting revision..."
          rows={3}
          maxLength={250}
          className="w-full rounded-none border border-[#E2E8F0] bg-white p-3 text-sm text-[#0F172A] focus:border-[#48B5E8] focus:outline-none"
        />
      </FormField>

      <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
        <LoadingButton
          type="button"
          isLoading={updateStatus.isPending && activeStatus === "APPROVED"}
          disabled={updateStatus.isPending}
          onClick={() => void handleAction("APPROVED")}
          className="h-9 whitespace-nowrap rounded-none bg-[#10B981] px-3 text-xs font-medium text-white hover:bg-[#059669] cursor-pointer"
        >
          <CheckCircle2 className="size-3.5 shrink-0" />
          <span>Approve</span>
        </LoadingButton>

        <LoadingButton
          type="button"
          isLoading={
            updateStatus.isPending && activeStatus === "REVISION_REQUESTED"
          }
          disabled={updateStatus.isPending}
          onClick={() => void handleAction("REVISION_REQUESTED")}
          className="h-9 whitespace-nowrap rounded-none bg-[#3A5578] px-3 text-xs font-medium text-white hover:bg-[#2D4565] cursor-pointer"
        >
          <RotateCcw className="size-3.5 shrink-0" />
          <span>Request Revision</span>
        </LoadingButton>

        <LoadingButton
          type="button"
          isLoading={updateStatus.isPending && activeStatus === "UNDER_REVIEW"}
          disabled={updateStatus.isPending}
          onClick={() => void handleAction("UNDER_REVIEW")}
          className="h-9 whitespace-nowrap rounded-none bg-[#DC2626] px-3 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
        >
          <XCircle className="size-3.5 shrink-0" />
          <span>Reject</span>
        </LoadingButton>
      </div>
    </div>
  );
}
