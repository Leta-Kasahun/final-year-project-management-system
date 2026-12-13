import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import {
  hasPdfSignature,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import {
  registerRepoBodySchema,
  uploadDocumentBodySchema,
} from "../schemas/workspace.schema.js";

describe("Module 5 Unit Tests — Schemas & File Utilities", () => {
  test("registerRepoBodySchema accepts valid https://github.com URLs", () => {
    expect(
      registerRepoBodySchema.safeParse({ url: "https://github.com/user/repo" })
        .success,
    ).toBe(true);
    expect(
      registerRepoBodySchema.safeParse({
        url: "https://github.com/org/project-name",
      }).success,
    ).toBe(true);
  });

  test("registerRepoBodySchema rejects non-GitHub and non-HTTPS URLs", () => {
    expect(
      registerRepoBodySchema.safeParse({ url: "https://gitlab.com/user/repo" })
        .success,
    ).toBe(false);
    expect(
      registerRepoBodySchema.safeParse({ url: "http://github.com/user/repo" })
        .success,
    ).toBe(false);
    expect(
      registerRepoBodySchema.safeParse({ url: "not-a-url" }).success,
    ).toBe(false);
    expect(
      registerRepoBodySchema.safeParse({
        url: "https://github.com.evil.com/user/repo",
      }).success,
    ).toBe(false);
  });

  test("uploadDocumentBodySchema accepts empty body and optional note within 500 chars", () => {
    expect(uploadDocumentBodySchema.safeParse({}).success).toBe(true);
    expect(
      uploadDocumentBodySchema.safeParse({ note: "Version 2 fixes" }).success,
    ).toBe(true);
    expect(
      uploadDocumentBodySchema.safeParse({ note: "x".repeat(501) }).success,
    ).toBe(false);
  });

  test("hasPdfSignature validates PDF magic bytes for workspace documents", async () => {
    const tempDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "fypms-ws-test-"),
    );
    try {
      const validPdf = path.join(tempDir, "srs.pdf");
      const fakePdf = path.join(tempDir, "fake.pdf");
      await fs.writeFile(validPdf, Buffer.from("%PDF-1.7\n%workspace-srs"));
      await fs.writeFile(fakePdf, Buffer.from("not-a-pdf-content"));
      expect(await hasPdfSignature(validPdf)).toBe(true);
      expect(await hasPdfSignature(fakePdf)).toBe(false);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  test("resolveSafeUploadPath prevents directory traversal for workspace uploads", () => {
    const valid = resolveSafeUploadPath("workspace/srs-doc.pdf");
    expect(
      valid.endsWith(path.join("uploads", "workspace", "srs-doc.pdf")),
    ).toBe(true);
    expect(() => resolveSafeUploadPath("../../etc/passwd")).toThrow();
    expect(() => resolveSafeUploadPath("../../../secrets.txt")).toThrow();
  });

  test("sanitizeDownloadFilename handles workspace document filenames", () => {
    expect(sanitizeDownloadFilename("SRS Report v2.pdf")).toBe(
      "SRS Report v2.pdf",
    );
    expect(sanitizeDownloadFilename("../../../etc/passwd")).toBe("passwd.pdf");
  });
});
