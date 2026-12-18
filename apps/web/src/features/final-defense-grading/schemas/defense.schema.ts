import { z } from "zod";
import { GRADE_MAXIMA } from "../utils/defense-ui.util";

function markSchema(max: number, label: string) {
  return z
    .number({ message: `${label} mark must be a valid number` })
    .finite(`${label} mark must be a finite number`)
    .min(0, `${label} mark cannot be negative`)
    .max(max, `${label} mark cannot exceed ${max}`);
}

export const createDefenseSchema = z.object({
  groupId: z.string().uuid("Select a valid project group"),
  examinerId: z.string().uuid("Invalid examiner ID").optional(),
  defenseDate: z.string().datetime("Invalid defense date").optional(),
  venue: z
    .string()
    .trim()
    .min(1, "Venue cannot be blank")
    .max(200, "Venue must be at most 200 characters")
    .optional(),
  notes: z
    .string()
    .trim()
    .max(2000, "Notes must be at most 2000 characters")
    .optional(),
});

export const submitGradeEntrySchema = z.object({
  studentId: z.string().uuid("Invalid student profile ID"),
  expectedVersion: z.number().int().min(1).optional(),
  documentationMark: markSchema(GRADE_MAXIMA.DOCUMENTATION, "Documentation"),
  implementationMark: markSchema(GRADE_MAXIMA.IMPLEMENTATION, "Implementation"),
  proposalMark: markSchema(GRADE_MAXIMA.PROPOSAL, "Proposal"),
  individualMark: markSchema(GRADE_MAXIMA.INDIVIDUAL, "Individual"),
  comments: z.string().trim().max(2000).nullable().optional(),
});

export const draftGradeEntrySchema = z.object({
  studentId: z.string().uuid("Invalid student profile ID"),
  expectedVersion: z.number().int().min(1).optional(),
  documentationMark: markSchema(GRADE_MAXIMA.DOCUMENTATION, "Documentation")
    .nullable()
    .optional(),
  implementationMark: markSchema(GRADE_MAXIMA.IMPLEMENTATION, "Implementation")
    .nullable()
    .optional(),
  proposalMark: markSchema(GRADE_MAXIMA.PROPOSAL, "Proposal")
    .nullable()
    .optional(),
  individualMark: markSchema(GRADE_MAXIMA.INDIVIDUAL, "Individual")
    .nullable()
    .optional(),
  comments: z.string().trim().max(2000).nullable().optional(),
});
