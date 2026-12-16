import { z } from "zod";

export const MAX_WORKSPACE_DOC_SIZE_BYTES = 20 * 1024 * 1024;

export function validateWorkspaceDocFile(file: File): string | null {
  const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
  const isPdfMime =
    file.type === "" ||
    file.type === "application/pdf" ||
    file.type === "application/x-pdf";
  if (!isPdfExt || !isPdfMime) return "Only PDF (.pdf) files are allowed";
  if (file.size <= 0) return "Selected file is empty";
  if (file.size > MAX_WORKSPACE_DOC_SIZE_BYTES)
    return "File size must not exceed 20 MB";
  return null;
}

export const uploadDocumentSchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, "Note must be at most 500 characters")
    .optional(),
});

export const registerRepoSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return (
            parsed.hostname === "github.com" && parsed.protocol === "https:"
          );
        } catch {
          return false;
        }
      },
      { message: "Only https://github.com repository URLs are accepted" },
    ),
});
