import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { TitleDecisionType } from "../../../generated/prisma/client.js";
import {
  hasPdfSignature,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import {
  normalizeTitleText,
  saveTitleDraftBodySchema,
  submitDecisionBodySchema,
} from "../schemas/index.js";

describe("Module 3 Unit Tests — Schemas & File Utilities", () => {
  test("normalizeTitleText trims, collapses whitespace, and lowercases", () => {
    expect(normalizeTitleText("  AI   Powered  FYP   System  ")).toBe(
      "ai powered fyp system",
    );
  });

  test("saveTitleDraftBodySchema rejects duplicate titles differing only by case/spaces", () => {
    const result = saveTitleDraftBodySchema.safeParse({
      titles: [
        { slotIndex: 1, title: "Smart Campus Navigation", description: "Desc 1" },
        { slotIndex: 2, title: "  smart  campus   navigation ", description: "Desc 2" },
      ],
    });
    expect(result.success).toBe(false);
  });

  test("saveTitleDraftBodySchema rejects duplicate slot indices or > 3 titles", () => {
    const dupSlot = saveTitleDraftBodySchema.safeParse({
      titles: [
        { slotIndex: 1, title: "Title One", description: "D1" },
        { slotIndex: 1, title: "Title Two", description: "D2" },
      ],
    });
    expect(dupSlot.success).toBe(false);

    const fourTitles = saveTitleDraftBodySchema.safeParse({
      titles: [
        { slotIndex: 1, title: "A", description: "D" },
        { slotIndex: 2, title: "B", description: "D" },
        { slotIndex: 3, title: "C", description: "D" },
        { slotIndex: 3, title: "D", description: "D" },
      ],
    });
    expect(fourTitles.success).toBe(false);
  });

  test("submitDecisionBodySchema enforces BR-06 approval and rejection rules", () => {
    expect(
      submitDecisionBodySchema.safeParse({
        decisionType: TitleDecisionType.APPROVED,
      }).success,
    ).toBe(false);

    expect(
      submitDecisionBodySchema.safeParse({
        decisionType: TitleDecisionType.REJECTED_ALL,
        feedback: "  ",
      }).success,
    ).toBe(false);

    expect(
      submitDecisionBodySchema.safeParse({
        decisionType: TitleDecisionType.REJECTED_ALL,
        selectedTitleId: randomUUID(),
        feedback: "Scope too broad across all three titles",
      }).success,
    ).toBe(false);

    expect(
      submitDecisionBodySchema.safeParse({
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: randomUUID(),
        feedback: "Well scoped and feasible",
        titleReviews: [{ titleId: randomUUID(), comment: "Duplicate idea" }],
      }).success,
    ).toBe(true);
  });

  test("hasPdfSignature validates %PDF- magic bytes and rejects spoofed files", async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "fypms-pdf-test-"));
    try {
      const validPdf = path.join(tempDir, "valid.pdf");
      const fakePdf = path.join(tempDir, "fake.pdf");
      await fs.writeFile(validPdf, Buffer.from("%PDF-1.7\n%test"));
      await fs.writeFile(fakePdf, Buffer.from("MZ-not-a-pdf"));

      expect(await hasPdfSignature(validPdf)).toBe(true);
      expect(await hasPdfSignature(fakePdf)).toBe(false);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  test("resolveSafeUploadPath prevents directory traversal", () => {
    const valid = resolveSafeUploadPath("titles/sample.pdf");
    expect(valid.endsWith(path.join("uploads", "titles", "sample.pdf"))).toBe(true);

    expect(() => resolveSafeUploadPath("../../etc/passwd")).toThrow();
    expect(() => resolveSafeUploadPath("../../../secrets.txt")).toThrow();
  });

  test("sanitizeDownloadFilename strips unsafe characters and ensures .pdf extension", () => {
    expect(sanitizeDownloadFilename("../my report?.docx")).toBe(
      "my report_.docx.pdf",
    );
    expect(sanitizeDownloadFilename("concept-note.pdf")).toBe("concept-note.pdf");
  });
});
