import { z } from "zod";

export const MAX_PROPOSAL_PDF_BYTES = 10 * 1024 * 1024;
const ALLOWED_PDF_MIMES = new Set(["application/pdf", "application/x-pdf"]);

export function validateProposalPdfFile(
  file: { name: string; type: string; size: number } | null | undefined,
): string | null {
  if (!file) return "Please select a proposal PDF file.";
  const hasPdfExt = file.name.toLowerCase().endsWith(".pdf");
  const hasPdfMime =
    !file.type || ALLOWED_PDF_MIMES.has(file.type.toLowerCase());
  if (!hasPdfExt || !hasPdfMime) {
    return "Only .pdf files are allowed for proposals.";
  }
  if (file.size <= 0) {
    return "Selected PDF file cannot be empty.";
  }
  if (file.size > MAX_PROPOSAL_PDF_BYTES) {
    return "Proposal PDF size must be 10 MB or less.";
  }
  return null;
}

export const proposalReviewFormSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT", "REQUEST_REVISION"]),
    comments: z.string().trim().max(2000, "Comments cannot exceed 2000 characters").optional(),
    requiredCorrections: z
      .string()
      .trim()
      .max(2000, "Required corrections cannot exceed 2000 characters")
      .optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.decision === "REQUEST_REVISION" &&
      (!val.requiredCorrections || val.requiredCorrections.trim().length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["requiredCorrections"],
        message: "Required corrections must be provided when requesting revision.",
      });
    }
  });
