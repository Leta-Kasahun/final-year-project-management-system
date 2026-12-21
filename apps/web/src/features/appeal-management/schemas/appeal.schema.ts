import { z } from "zod";

export const submitAppealFormSchema = z.object({
  finalResultId: z.string().uuid("Select a published result"),
  components: z
    .array(
      z.object({
        componentType: z.enum([
          "DOCUMENTATION",
          "IMPLEMENTATION",
          "PROPOSAL",
          "ADVISOR_EVALUATION",
        ]),
        explanation: z
          .string()
          .trim()
          .min(20, "Explanation must be at least 20 characters")
          .max(5000),
        advisorCriteria: z
          .array(z.enum(["CP1", "CP2", "CP3", "CP4", "CP5", "CP6"]))
          .optional(),
      }),
    )
    .min(1, "Select at least one component to appeal")
    .superRefine((items, ctx) => {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (
          item?.componentType === "ADVISOR_EVALUATION" &&
          (!item.advisorCriteria || item.advisorCriteria.length === 0)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [i, "advisorCriteria"],
            message: "Select at least one CP1–CP6 criterion",
          });
        }
      }
    }),
  confirmAccuracy: z.literal(true, {
    message: "You must confirm that the submitted information is accurate",
  }),
});

export type SubmitAppealFormInput = z.infer<typeof submitAppealFormSchema>;
