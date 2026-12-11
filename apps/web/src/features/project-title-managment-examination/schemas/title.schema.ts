import { z } from "zod";

export const MAX_TITLE_PDF_SIZE_BYTES = 10 * 1024 * 1024;

export function normalizeTitleText(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function validateTitlePdfFile(file: File): string | null {
  const isPdfExtension = file.name.toLowerCase().endsWith(".pdf");
  const isPdfMime =
    file.type === "" ||
    file.type === "application/pdf" ||
    file.type === "application/x-pdf";

  if (!isPdfExtension || !isPdfMime) {
    return "Only PDF (.pdf) files are allowed";
  }
  if (file.size <= 0) {
    return "Selected PDF file is empty";
  }
  if (file.size > MAX_TITLE_PDF_SIZE_BYTES) {
    return "PDF file size must not exceed 10 MB";
  }
  return null;
}

export const draftSlotSchema = z.object({
  slotIndex: z.number().int().min(1).max(3),
  title: z
    .string()
    .trim()
    .min(1, "Title text is required")
    .max(200, "Title must be at most 200 characters"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be at most 2000 characters"),
});

export const saveDraftSchema = z
  .object({
    titles: z
      .array(draftSlotSchema)
      .min(1, "Enter at least one title option to save a draft")
      .max(3, "At most 3 title options are allowed"),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const [index, item] of data.titles.entries()) {
      const normalized = normalizeTitleText(item.title);
      if (seen.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["titles", index, "title"],
          message: "All titles in a round must be distinct",
        });
      }
      seen.add(normalized);
    }
  });

export const fullRoundSubmissionSchema = z
  .object({
    titles: z
      .array(
        z.object({
          slotIndex: z.number().int().min(1).max(3),
          title: z
            .string()
            .trim()
            .min(3, "Title must be at least 3 characters")
            .max(200, "Title must be at most 200 characters"),
          description: z
            .string()
            .trim()
            .min(1, "Description is required")
            .max(2000, "Description must be at most 2000 characters"),
          hasFile: z.boolean().refine((v) => v, {
            message: "PDF attachment is required",
          }),
        }),
      )
      .length(3, "Exactly 3 title options are required"),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const [index, item] of data.titles.entries()) {
      const normalized = normalizeTitleText(item.title);
      if (seen.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["titles", index, "title"],
          message: "All 3 titles must be distinct",
        });
      }
      seen.add(normalized);
    }
  });

export const examinerDecisionSchema = z
  .object({
    decisionType: z.enum(["APPROVED", "REJECTED_ALL"]),
    selectedTitleId: z.string().uuid().optional(),
    feedback: z
      .string()
      .trim()
      .max(2000, "Feedback must be at most 2000 characters")
      .optional(),
    titleReviews: z
      .array(
        z.object({
          titleId: z.string().uuid(),
          comment: z.string().trim().max(1000).optional(),
        }),
      )
      .max(3)
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decisionType === "APPROVED" && !data.selectedTitleId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["selectedTitleId"],
        message: "Select one title to approve",
      });
    }
    if (
      data.decisionType === "REJECTED_ALL" &&
      (!data.feedback || data.feedback.trim().length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["feedback"],
        message: "Rejection feedback is required (at least 3 characters)",
      });
    }
  });
