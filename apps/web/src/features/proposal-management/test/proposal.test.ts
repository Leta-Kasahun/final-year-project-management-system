import { describe, expect, test } from "vitest";
import { ApiClientError } from "@/lib/apiClient";
import { getFriendlyErrorMessage } from "@/shared/utils";
import {
  MAX_PROPOSAL_PDF_BYTES,
  proposalReviewFormSchema,
  validateProposalPdfFile,
} from "../schemas/proposal.schema";

describe("Module 4 Frontend Tests — Proposal Schemas & File Validation", () => {
  test("validateProposalPdfFile accepts valid PDFs under 10 MB", () => {
    const valid = new File(["%PDF-1.4\n%content"], "proposal.pdf", {
      type: "application/pdf",
    });
    expect(validateProposalPdfFile(valid)).toBeNull();
  });

  test("validateProposalPdfFile rejects missing, non-PDF, empty, or oversized files", () => {
    expect(validateProposalPdfFile(null)).toBeTruthy();

    const wrongExt = new File(["hello"], "proposal.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(validateProposalPdfFile(wrongExt)).toBeTruthy();

    const empty = new File([], "empty.pdf", { type: "application/pdf" });
    expect(validateProposalPdfFile(empty)).toBeTruthy();

    const oversized = {
      name: "huge.pdf",
      type: "application/pdf",
      size: MAX_PROPOSAL_PDF_BYTES + 1,
    } as File;
    expect(validateProposalPdfFile(oversized)).toBeTruthy();
  });

  test("proposalReviewFormSchema requires requiredCorrections only for REQUEST_REVISION", () => {
    expect(
      proposalReviewFormSchema.safeParse({
        decision: "APPROVE",
        comments: "Strong methodology and clear milestones.",
      }).success,
    ).toBe(true);

    expect(
      proposalReviewFormSchema.safeParse({
        decision: "REQUEST_REVISION",
        requiredCorrections: "   ",
      }).success,
    ).toBe(false);

    expect(
      proposalReviewFormSchema.safeParse({
        decision: "REQUEST_REVISION",
        requiredCorrections: "Clarify timeline and evaluation plan.",
      }).success,
    ).toBe(true);
  });

  test("getFriendlyErrorMessage hides raw Express route-not-found strings", () => {
    const err = new ApiClientError(404, "Route GET /api/v1 not found", "NOT_FOUND");
    const msg = getFriendlyErrorMessage(err);
    expect(msg).not.toContain("Route GET");
    expect(msg).toContain("unavailable");
  });
});
