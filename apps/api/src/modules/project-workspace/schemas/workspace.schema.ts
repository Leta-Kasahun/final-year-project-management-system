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
          return parsed.hostname === "github.com" && parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Only https://github.com repository URLs are accepted" },
    ),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentBodySchema>;
export type RegisterRepoInput = z.infer<typeof registerRepoBodySchema>;
