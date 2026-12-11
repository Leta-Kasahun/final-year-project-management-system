import { z } from "zod";
import {
  TitleDecisionType,
  TitleRoundStatus,
} from "../../../generated/prisma/client.js";

export function normalizeTitleText(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export const roundIdParamsSchema = z.object({
  roundId: z.string().uuid("Invalid round ID"),
});

export const groupIdParamsSchema = z.object({
  groupId: z.string().uuid("Invalid group ID"),
});

export const titleIdParamsSchema = z.object({
  titleId: z.string().uuid("Invalid title ID"),
});

export const slotUploadParamsSchema = z.object({
  roundId: z.string().uuid("Invalid round ID"),
  slotIndex: z.coerce
    .number()
    .int("Slot index must be an integer")
    .min(1, "Slot index must be between 1 and 3")
    .max(3, "Slot index must be between 1 and 3"),
});

export const myGroupTitlesQuerySchema = z.object({
  groupId: z.string().uuid("Invalid group ID").optional(),
});

const draftTitleSlotSchema = z.object({
  slotIndex: z.number().int().min(1).max(3),
  title: z
    .string()
    .trim()
    .min(1, "Title text is required")
    .max(200, "Title must be at most 200 characters"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be at most 2000 characters")
    .default(""),
});

export const saveTitleDraftBodySchema = z
  .object({
    groupId: z.string().uuid("Invalid group ID").optional(),
    titles: z
      .array(draftTitleSlotSchema)
      .min(1, "At least one title option is required")
      .max(3, "A round can contain at most 3 titles"),
  })
  .superRefine((data, ctx) => {
    const seenSlots = new Set<number>();
    const seenTitles = new Set<string>();

    for (const [index, item] of data.titles.entries()) {
      if (seenSlots.has(item.slotIndex)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["titles", index, "slotIndex"],
          message: `Duplicate slot index ${item.slotIndex}`,
        });
      }
      seenSlots.add(item.slotIndex);

      const normalized = normalizeTitleText(item.title);
      if (seenTitles.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["titles", index, "title"],
          message: "All titles within a submission round must be distinct",
        });
      }
      seenTitles.add(normalized);
    }
  });

export const listTitleRoundsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum([
      TitleRoundStatus.SUBMITTED,
      TitleRoundStatus.UNDER_REVIEW,
      TitleRoundStatus.APPROVED_TITLE_SELECTED,
      TitleRoundStatus.ALL_REJECTED,
    ])
    .optional(),
  cycleId: z.string().uuid("Invalid academic cycle ID").optional(),
  search: z.string().trim().min(1).max(100).optional(),
  sortBy: z
    .enum(["submittedAt", "roundNumber", "status", "createdAt"])
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export const monitoringQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cycleId: z.string().uuid("Invalid academic cycle ID").optional(),
  status: z
    .enum([
      "NOT_STARTED",
      TitleRoundStatus.DRAFT,
      TitleRoundStatus.SUBMITTED,
      TitleRoundStatus.UNDER_REVIEW,
      TitleRoundStatus.APPROVED_TITLE_SELECTED,
      TitleRoundStatus.ALL_REJECTED,
    ])
    .optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

const titleReviewCommentSchema = z.object({
  titleId: z.string().uuid("Invalid title ID"),
  comment: z
    .string()
    .trim()
    .max(1000, "Comment must be at most 1000 characters")
    .optional(),
});

export const submitDecisionBodySchema = z
  .object({
    decisionType: z.nativeEnum(TitleDecisionType),
    selectedTitleId: z.string().uuid("Invalid selected title ID").optional(),
    feedback: z
      .string()
      .trim()
      .max(2000, "Feedback must be at most 2000 characters")
      .optional(),
    titleReviews: z.array(titleReviewCommentSchema).max(3).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decisionType === TitleDecisionType.APPROVED && !data.selectedTitleId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["selectedTitleId"],
        message: "Select one of the three titles to approve",
      });
    }

    if (
      data.decisionType === TitleDecisionType.REJECTED_ALL &&
      data.selectedTitleId
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["selectedTitleId"],
        message: "Cannot select a title when rejecting all three titles",
      });
    }

    if (
      data.decisionType === TitleDecisionType.REJECTED_ALL &&
      (!data.feedback || data.feedback.trim().length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["feedback"],
        message: "Feedback explaining the rejection is required",
      });
    }
  });

export type SaveTitleDraftInput = z.infer<typeof saveTitleDraftBodySchema>;
export type ListTitleRoundsQuery = z.infer<typeof listTitleRoundsQuerySchema>;
export type TitleMonitoringQuery = z.infer<typeof monitoringQuerySchema>;
export type SubmitTitleDecisionInput = z.infer<typeof submitDecisionBodySchema>;
export type MyGroupTitlesQuery = z.infer<typeof myGroupTitlesQuerySchema>;
