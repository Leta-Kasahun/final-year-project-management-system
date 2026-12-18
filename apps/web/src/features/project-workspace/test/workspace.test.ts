import { describe, expect, test } from "vitest";
import { MAX_WORKSPACE_DOC_SIZE_BYTES, registerRepoSchema, uploadDocumentSchema, validateWorkspaceDocFile } from "../schemas/workspace.schema";

describe("Module 5 Frontend Tests — Schemas & File Validation", () => {
  test("registerRepoSchema accepts valid https://github.com URLs", () => {
    expect(registerRepoSchema.safeParse({ url: "https://github.com/user/my-fyp" }).success).toBe(true);
    expect(registerRepoSchema.safeParse({ url: "https://github.com/org/repo-name" }).success).toBe(true);
  });

  test("registerRepoSchema rejects non-GitHub and non-HTTPS URLs", () => {
    expect(registerRepoSchema.safeParse({ url: "https://gitlab.com/user/repo" }).success).toBe(false);
    expect(registerRepoSchema.safeParse({ url: "http://github.com/user/repo" }).success).toBe(false);
    expect(registerRepoSchema.safeParse({ url: "https://github.com.fake.io/user/repo" }).success).toBe(false);
    expect(registerRepoSchema.safeParse({ url: "" }).success).toBe(false);
  });

  test("uploadDocumentSchema allows empty body and optional note within 500 chars", () => {
    expect(uploadDocumentSchema.safeParse({}).success).toBe(true);
    expect(uploadDocumentSchema.safeParse({ note: "Initial SRS submission" }).success).toBe(true);
    expect(uploadDocumentSchema.safeParse({ note: "x".repeat(501) }).success).toBe(false);
  });

  test("validateWorkspaceDocFile enforces .pdf extension, mime, non-empty, 20 MB cap", () => {
    const valid = new File(["%PDF-1.4"], "srs.pdf", { type: "application/pdf" });
    expect(validateWorkspaceDocFile(valid)).toBeNull();
    const wrongExt = new File(["hello"], "srs.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    expect(validateWorkspaceDocFile(wrongExt)).toBeTruthy();
    const empty = new File([], "empty.pdf", { type: "application/pdf" });
    expect(validateWorkspaceDocFile(empty)).toBeTruthy();
    const oversized = { name: "huge.pdf", type: "application/pdf", size: MAX_WORKSPACE_DOC_SIZE_BYTES + 1 } as File;
    expect(validateWorkspaceDocFile(oversized)).toBeTruthy();
  });
});
