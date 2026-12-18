import { z } from "zod";
import { DocumentType } from "../../../generated/prisma/client.js";

export const groupIdParamsSchema = z.object({
  groupId: z.string().uuid("Invalid group ID"),
});

export const documentTypeParamsSchema = z.object({
  groupId: z.string().uuid("Invalid group ID"),
  type: z.nativeEnum(DocumentType),
});

export const versionIdParamsSchema = z.object({
  versionId: z.string().uuid("Invalid version ID"),
});

export const uploadDocumentBodySchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, "Note must be at most 500 characters")
    .optional(),
  submitMode: z.enum(["DRAFT", "SUBMITTED"]).optional(),
});

export const updateDocumentStatusBodySchema = z
  .object({
    status: z.enum(["UNDER_REVIEW", "APPROVED", "REVISION_REQUESTED"]),
    comment: z
      .string()
      .trim()
      .max(500, "Comment must be at most 500 characters")
      .optional(),
  })
  .refine(
    (data) =>
      data.status !== "REVISION_REQUESTED" ||
      Boolean(data.comment && data.comment.trim().length > 0),
    {
      message: "Review feedback is required when requesting revision",
      path: ["comment"],
    },
  );

export const listWorkspacesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  srsStatus: z
    .enum([
      "NONE",
      "SUBMITTED",
      "UNDER_REVIEW",
      "APPROVED",
      "REVISION_REQUESTED",
    ])
    .optional(),
  repoStatus: z.enum(["REGISTERED", "NOT_REGISTERED"]).optional(),
  sortBy: z.enum(["name", "submittedAt"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export const registerRepoBodySchema = z.object({
  url: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .max(500, "URL must be at most 500 characters")
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          if (parsed.protocol !== "https:" || parsed.hostname !== "github.com") {
            return false;
          }
          const segments = parsed.pathname.split("/").filter(Boolean);
          return segments.length >= 2;
        } catch {
          return false;
        }
      },
      {
        message:
          "Only valid https://github.com/owner/repo repository URLs are accepted",
      },
    ),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentBodySchema>;
export type UpdateDocumentStatusInput = z.infer<
  typeof updateDocumentStatusBodySchema
>;
export type ListWorkspacesQueryInput = z.infer<typeof listWorkspacesQuerySchema>;
export type RegisterRepoInput = z.infer<typeof registerRepoBodySchema>;
