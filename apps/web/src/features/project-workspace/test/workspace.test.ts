import { describe, expect, test } from "vitest";
import {
  MAX_WORKSPACE_DOC_SIZE_BYTES,
  registerRepoSchema,
  updateDocumentStatusSchema,
  uploadDocumentSchema,
  validateWorkspaceDocFile,
} from "../schemas/workspace.schema";

describe("Module 5 Frontend Tests — Workspace Schemas & File Validation", () => {
  test("validateWorkspaceDocFile accepts valid PDFs under 20 MB", () => {
    const valid = new File(["%PDF-1.7\n%srs"], "gamma-srs.pdf", {
      type: "application/pdf",
    });
    expect(validateWorkspaceDocFile(valid)).toBeNull();
  });

  test("validateWorkspaceDocFile rejects missing, non-PDF, empty, and oversized files", () => {
    expect(validateWorkspaceDocFile(null)).toBeTruthy();

    const wrongExt = new File(["hello"], "srs.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(validateWorkspaceDocFile(wrongExt)).toBeTruthy();

    const empty = new File([], "empty.pdf", { type: "application/pdf" });
    expect(validateWorkspaceDocFile(empty)).toBeTruthy();

    const oversized = {
      name: "huge-srs.pdf",
      type: "application/pdf",
      size: MAX_WORKSPACE_DOC_SIZE_BYTES + 1,
    } as File;
    expect(validateWorkspaceDocFile(oversized)).toBeTruthy();
  });

  test("registerRepoSchema validates https://github.com/owner/repo URLs", () => {
    expect(
      registerRepoSchema.safeParse({ url: "https://github.com/org/repo" })
        .success,
    ).toBe(true);
    expect(
      registerRepoSchema.safeParse({ url: "https://github.com/only-owner" })
        .success,
    ).toBe(false);
    expect(
      registerRepoSchema.safeParse({ url: "http://github.com/org/repo" })
        .success,
    ).toBe(false);
    expect(
      registerRepoSchema.safeParse({ url: "https://gitlab.com/org/repo" })
        .success,
    ).toBe(false);
  });

  test("updateDocumentStatusSchema enforces comment for REVISION_REQUESTED and uploadDocumentSchema caps note length", () => {
    expect(
      updateDocumentStatusSchema.safeParse({ status: "APPROVED" }).success,
    ).toBe(true);
    expect(
      updateDocumentStatusSchema.safeParse({ status: "REVISION_REQUESTED" })
        .success,
    ).toBe(false);
    expect(
      updateDocumentStatusSchema.safeParse({
        status: "REVISION_REQUESTED",
        comment: "Add sequence diagrams for SRS section 3",
      }).success,
    ).toBe(true);

    expect(uploadDocumentSchema.safeParse({ note: "v1" }).success).toBe(true);
    expect(
      uploadDocumentSchema.safeParse({ note: "x".repeat(501) }).success,
    ).toBe(false);
  });
});
