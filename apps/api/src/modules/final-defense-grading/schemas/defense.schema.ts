import { z } from "zod";
import {
  DefenseStatus,
  GradeComponentType,
} from "../../../generated/prisma/client.js";
import { GRADE_COMPONENT_MAXIMA } from "../types/index.js";

function componentMarkSchema(max: number, label: string) {
  return z
    .number({
      message: `${label} mark must be a valid number`,
    })
    .finite(`${label} mark must be a finite number`)
    .min(0, `${label} mark cannot be negative`)
    .max(max, `${label} mark cannot exceed ${max}`);
}

export const defenseIdParamsSchema = z.object({
  defenseId: z.string().uuid("Invalid defense record ID"),
});

export const listEligibleGroupsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cycleId: z.string().uuid("Invalid academic cycle ID").optional(),
  search: z.string().trim().min(1).max(100).optional(),
  onlyWithoutDefense: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export const listDefensesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.nativeEnum(DefenseStatus).optional(),
  cycleId: z.string().uuid("Invalid academic cycle ID").optional(),
  examinerId: z.string().uuid("Invalid examiner ID").optional(),
  search: z.string().trim().min(1).max(100).optional(),
  sortBy: z.enum(["defenseDate", "createdAt", "status", "updatedAt"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export const createDefenseBodySchema = z.object({
  groupId: z.string().uuid("Invalid project group ID"),
  examinerId: z.string().uuid("Invalid examiner user ID").optional(),
  defenseDate: z.string().datetime({ message: "Invalid ISO defense date" }).optional(),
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

export const updateDefenseBodySchema = z
  .object({
    examinerId: z.string().uuid("Invalid examiner user ID").nullable().optional(),
    defenseDate: z
      .string()
      .datetime({ message: "Invalid ISO defense date" })
      .nullable()
      .optional(),
    venue: z
      .string()
      .trim()
      .max(200, "Venue must be at most 200 characters")
      .nullable()
      .optional(),
    notes: z
      .string()
      .trim()
      .max(2000, "Notes must be at most 2000 characters")
      .nullable()
      .optional(),
    status: z.nativeEnum(DefenseStatus).optional(),
  })
  .refine(
    (data) =>
      data.examinerId !== undefined ||
      data.defenseDate !== undefined ||
      data.venue !== undefined ||
      data.notes !== undefined ||
      data.status !== undefined,
    { message: "At least one defense field must be provided" },
  );

const draftStudentGradeItemSchema = z.object({
  studentId: z.string().uuid("Invalid student profile ID"),
  expectedVersion: z.number().int().min(1).optional(),
  documentationMark: componentMarkSchema(
    GRADE_COMPONENT_MAXIMA[GradeComponentType.DOCUMENTATION],
    "Documentation",
  )
    .nullable()
    .optional(),
  implementationMark: componentMarkSchema(
    GRADE_COMPONENT_MAXIMA[GradeComponentType.IMPLEMENTATION],
    "Implementation",
  )
    .nullable()
    .optional(),
  proposalMark: componentMarkSchema(
    GRADE_COMPONENT_MAXIMA[GradeComponentType.PROPOSAL],
    "Proposal",
  )
    .nullable()
    .optional(),
  comments: z
    .string()
    .trim()
    .max(2000, "Comments must be at most 2000 characters")
    .nullable()
    .optional(),
  componentComments: z
    .object({
      DOCUMENTATION: z.string().trim().max(1000).nullable().optional(),
      IMPLEMENTATION: z.string().trim().max(1000).nullable().optional(),
      PROPOSAL: z.string().trim().max(1000).nullable().optional(),
      INDIVIDUAL: z
        .never({
          message:
            "Examiners cannot enter comments for the Individual component; it belongs exclusively to the Advisor Evaluation (CP1–CP6).",
        })
        .optional(),
    })
    .optional(),
  individualMark: z
    .never({
      message:
        "Examiners cannot enter or update the Individual component (20 marks). It must come exclusively from the approved Advisor Evaluation (CP1–CP6).",
    })
    .optional(),
});

export const saveDraftGradesBodySchema = z
  .object({
    grades: z
      .array(draftStudentGradeItemSchema)
      .min(1, "At least one student grade entry is required")
      .max(10, "Too many student grade entries"),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const [index, entry] of data.grades.entries()) {
      if (seen.has(entry.studentId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["grades", index, "studentId"],
          message: "Duplicate student ID in grade batch",
        });
      }
      seen.add(entry.studentId);
    }
  });

const submitStudentGradeItemSchema = z.object({
  studentId: z.string().uuid("Invalid student profile ID"),
  expectedVersion: z.number().int().min(1).optional(),
  documentationMark: componentMarkSchema(
    GRADE_COMPONENT_MAXIMA[GradeComponentType.DOCUMENTATION],
    "Documentation",
  ),
  implementationMark: componentMarkSchema(
    GRADE_COMPONENT_MAXIMA[GradeComponentType.IMPLEMENTATION],
    "Implementation",
  ),
  proposalMark: componentMarkSchema(
    GRADE_COMPONENT_MAXIMA[GradeComponentType.PROPOSAL],
    "Proposal",
  ),
  individualMark: z
    .never({
      message:
        "Examiners cannot enter or submit the Individual component (20 marks). It must come exclusively from the approved Advisor Evaluation (CP1–CP6).",
    })
    .optional(),
  comments: z
    .string()
    .trim()
    .max(2000, "Comments must be at most 2000 characters")
    .nullable()
    .optional(),
  componentComments: z
    .object({
      DOCUMENTATION: z.string().trim().max(1000).nullable().optional(),
      IMPLEMENTATION: z.string().trim().max(1000).nullable().optional(),
      PROPOSAL: z.string().trim().max(1000).nullable().optional(),
      INDIVIDUAL: z
        .never({
          message:
            "Examiners cannot enter comments for the Individual component; it belongs exclusively to the Advisor Evaluation (CP1–CP6).",
        })
        .optional(),
    })
    .optional(),
});

export const submitDefenseGradesBodySchema = z
  .object({
    grades: z
      .array(submitStudentGradeItemSchema)
      .min(1, "At least one student grade must be submitted")
      .max(10, "Too many student grade entries"),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const [index, entry] of data.grades.entries()) {
      if (seen.has(entry.studentId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["grades", index, "studentId"],
          message: "Duplicate student ID in grade submission",
        });
      }
      seen.add(entry.studentId);
    }
  });

export type ListEligibleGroupsQuery = z.infer<typeof listEligibleGroupsQuerySchema>;
export type ListDefensesQuery = z.infer<typeof listDefensesQuerySchema>;
export type CreateDefenseInput = z.infer<typeof createDefenseBodySchema>;
export type UpdateDefenseInput = z.infer<typeof updateDefenseBodySchema>;
export type SaveDraftGradesInput = z.infer<typeof saveDraftGradesBodySchema>;
export type SubmitDefenseGradesInput = z.infer<typeof submitDefenseGradesBodySchema>;
