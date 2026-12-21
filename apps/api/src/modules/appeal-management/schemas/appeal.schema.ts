import { z } from "zod";
import {
  AppealAdvisorCriterion,
  AppealComponentDecisionType,
  AppealComponentType,
  AppealCorrectionStatus,
  AppealOverallRecommendation,
  AppealStatus,
} from "../../../generated/prisma/client.js";

export const appealIdParamsSchema = z.object({
  appealId: z.string().uuid("Invalid appeal ID"),
});

export const appealDocumentParamsSchema = z.object({
  appealId: z.string().uuid("Invalid appeal ID"),
  documentId: z.string().uuid("Invalid document ID"),
});

export const advisorCriteriaUpdateSchema = z
  .object({
    cp1Mark: z.number().finite().min(0).max(3).optional(),
    cp2Mark: z.number().finite().min(0).max(3).optional(),
    cp3Mark: z.number().finite().min(0).max(4).optional(),
    cp4Mark: z.number().finite().min(0).max(4).optional(),
    cp5Mark: z.number().finite().min(0).max(3).optional(),
    cp6Mark: z.number().finite().min(0).max(3).optional(),
  })
  .strict();

export const submitAppealComponentSchema = z
  .object({
    componentType: z.nativeEnum(AppealComponentType),
    explanation: z
      .string()
      .trim()
      .min(20, "Explanation must be at least 20 characters")
      .max(5000, "Explanation cannot exceed 5000 characters"),
    advisorCriteria: z.array(z.nativeEnum(AppealAdvisorCriterion)).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.componentType === AppealComponentType.ADVISOR_EVALUATION) {
      if (!val.advisorCriteria || val.advisorCriteria.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["advisorCriteria"],
          message: "Select at least one CP1–CP6 criterion for Advisor Evaluation appeals",
        });
      }
    } else if (val.advisorCriteria && val.advisorCriteria.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["advisorCriteria"],
        message: "Advisor criteria can only be specified for Advisor Evaluation appeals",
      });
    }
  });

export const submitAppealBodySchema = z
  .object({
    finalResultId: z.string().uuid("Invalid published result ID"),
    components: z
      .array(submitAppealComponentSchema)
      .min(1, "Select at least one result component to appeal")
      .max(4),
    confirmAccuracy: z.literal(true, {
      message: "You must confirm that the submitted information is accurate",
    }),
  })
  .superRefine((val, ctx) => {
    const types = val.components.map((c) => c.componentType);
    if (new Set(types).size !== types.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["components"],
        message: "Each result component can only be appealed once per submission",
      });
    }
  });

export const listAppealsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.nativeEnum(AppealStatus).optional(),
  componentType: z.nativeEnum(AppealComponentType).optional(),
  correctionStatus: z.nativeEnum(AppealCorrectionStatus).optional(),
  search: z.string().trim().max(120).optional(),
});

export const requestInfoBodySchema = z.object({
  message: z
    .string()
    .trim()
    .min(10, "Please explain what additional information is required")
    .max(3000),
});

export const infoResponseBodySchema = z.object({
  response: z
    .string()
    .trim()
    .min(10, "Please provide a clear response (minimum 10 characters)")
    .max(5000),
});

export const assignCommitteeBodySchema = z.object({
  committeeUserId: z.string().uuid("Invalid Examiner Committee user ID"),
  reason: z.string().trim().max(2000).optional(),
});

export const requestRereviewBodySchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, "Provide a reason for requesting another review version")
    .max(3000),
});

export const assignIndependentReviewerBodySchema = z.object({
  reviewerUserId: z.string().uuid("Invalid reviewer user ID"),
  reason: z.string().trim().min(10).max(2000),
});

export const internalNotesBodySchema = z.object({
  notes: z.string().trim().max(5000),
});

export const submitReviewBodySchema = z.object({
  overallRecommendation: z.nativeEnum(AppealOverallRecommendation),
  overallSummary: z.string().trim().min(20).max(5000),
  studentVisibleSummary: z.string().trim().max(3000).optional(),
  components: z
    .array(
      z.object({
        appealComponentId: z.string().uuid("Invalid appeal component ID"),
        finding: z.string().trim().min(10).max(5000),
        recommendation: z.nativeEnum(AppealComponentDecisionType),
        recommendedMark: z.number().finite().min(0).max(30).optional(),
        recommendedCriteria: advisorCriteriaUpdateSchema.optional(),
        internalNotes: z.string().trim().max(3000).optional(),
      }),
    )
    .min(1),
});

export const componentDecisionsBodySchema = z.object({
  decisions: z
    .array(
      z.object({
        appealComponentId: z.string().uuid("Invalid appeal component ID"),
        decision: z.nativeEnum(AppealComponentDecisionType),
        reason: z
          .string()
          .trim()
          .min(10, "A decision reason of at least 10 characters is required")
          .max(3000),
        revisedMark: z.number().finite().min(0).max(30).optional(),
        revisedCriteria: advisorCriteriaUpdateSchema.optional(),
      }),
    )
    .min(1),
});

export const finalizeDecisionBodySchema = z.object({
  explanation: z
    .string()
    .trim()
    .min(20, "Provide a clear final decision explanation (minimum 20 characters)")
    .max(5000),
});

export const closeAppealBodySchema = z.object({
  reason: z.string().trim().max(2000).optional(),
});

export const reopenAppealBodySchema = z.object({
  reason: z
    .string()
    .trim()
    .min(20, "Reopening requires a clear reason documenting the administrative mistake (minimum 20 characters)")
    .max(3000),
});

export const advisorClarificationBodySchema = z.object({
  clarification: z
    .string()
    .trim()
    .min(15, "Clarification must be at least 15 characters")
    .max(5000),
});
