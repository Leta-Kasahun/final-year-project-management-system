import { z } from "zod";

export const MAX_WORKSPACE_DOC_SIZE_BYTES = 20 * 1024 * 1024;

export function validateWorkspaceDocFile(file: File | null): string | null {
  if (!file) return "Please select a PDF file.";
  const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
  const isPdfMime =
    file.type === "" ||
    file.type === "application/pdf" ||
    file.type === "application/x-pdf";
  if (!isPdfExt || !isPdfMime) return "Only PDF (.pdf) files are allowed";
  if (file.size <= 0) return "Selected file is empty";
  if (file.size > MAX_WORKSPACE_DOC_SIZE_BYTES) {
    return "File size must not exceed 20 MB";
  }
  return null;
}

export const uploadDocumentSchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, "Note must be at most 500 characters")
    .optional(),
});

export const updateDocumentStatusSchema = z
  .object({
    status: z.enum(["UNDER_REVIEW", "APPROVED", "REVISION_REQUESTED"]),
    comment: z
      .string()
      .trim()
      .max(500, "Feedback must be at most 500 characters")
      .optional(),
  })
  .refine(
    (val) =>
      val.status !== "REVISION_REQUESTED" ||
      Boolean(val.comment && val.comment.trim().length > 0),
    {
      message: "Feedback is required when requesting revision.",
      path: ["comment"],
    },
  );

export const registerRepoSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Must be a valid URL")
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
