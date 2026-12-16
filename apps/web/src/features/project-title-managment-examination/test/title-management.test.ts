import { describe, expect, test } from "vitest";
import {
  examinerDecisionSchema,
  fullRoundSubmissionSchema,
  MAX_TITLE_PDF_SIZE_BYTES,
  normalizeTitleText,
  saveDraftSchema,
  validateTitlePdfFile,
} from "../schemas/title.schema";
import {
  buildDraftSlotsFromRound,
  formatPdfSize,
  ROUND_STATUS_META,
  TITLE_STATUS_META,
} from "../utils/title-ui.util";

describe("Module 3 Frontend Tests — Schemas & UI Helpers", () => {
  test("normalizeTitleText and saveDraftSchema detect duplicate titles", () => {
    expect(normalizeTitleText("  Smart   Campus ")).toBe("smart campus");
    const dup = saveDraftSchema.safeParse({
      titles: [
        { slotIndex: 1, title: "Smart Campus", description: "Desc 1" },
        { slotIndex: 2, title: "smart campus", description: "Desc 2" },
      ],
    });
    expect(dup.success).toBe(false);
  });

  test("fullRoundSubmissionSchema enforces 3 distinct titles, descriptions, and PDFs", () => {
    const missingFile = fullRoundSubmissionSchema.safeParse({
      titles: [
        { slotIndex: 1, title: "Title One", description: "D1", hasFile: true },
        { slotIndex: 2, title: "Title Two", description: "D2", hasFile: false },
        { slotIndex: 3, title: "Title Three", description: "D3", hasFile: true },
      ],
    });
    expect(missingFile.success).toBe(false);

    const valid = fullRoundSubmissionSchema.safeParse({
      titles: [
        { slotIndex: 1, title: "Title One", description: "D1", hasFile: true },
        { slotIndex: 2, title: "Title Two", description: "D2", hasFile: true },
        { slotIndex: 3, title: "Title Three", description: "D3", hasFile: true },
      ],
    });
    expect(valid.success).toBe(true);
  });

  test("examinerDecisionSchema requires selectedTitleId on APPROVED and feedback on REJECTED_ALL", () => {
    expect(
      examinerDecisionSchema.safeParse({ decisionType: "APPROVED" }).success,
    ).toBe(false);
    expect(
      examinerDecisionSchema.safeParse({
        decisionType: "REJECTED_ALL",
        feedback: " ",
      }).success,
    ).toBe(false);
    expect(
      examinerDecisionSchema.safeParse({
        decisionType: "REJECTED_ALL",
        feedback: "Needs stronger technical justification",
      }).success,
    ).toBe(true);
  });

  test("validateTitlePdfFile checks .pdf extension, mime type, non-empty, and 10 MB cap", () => {
    const valid = new File(["%PDF-1.4"], "concept.pdf", {
      type: "application/pdf",
    });
    expect(validateTitlePdfFile(valid)).toBeNull();

    const wrongExt = new File(["hello"], "concept.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    expect(validateTitlePdfFile(wrongExt)).toBeTruthy();

    const emptyPdf = new File([], "empty.pdf", { type: "application/pdf" });
    expect(validateTitlePdfFile(emptyPdf)).toBeTruthy();

    const oversized = {
      name: "huge.pdf",
      type: "application/pdf",
      size: MAX_TITLE_PDF_SIZE_BYTES + 1,
    } as File;
    expect(validateTitlePdfFile(oversized)).toBeTruthy();
  });

  test("UI helpers map statuses and build 3 draft slots cleanly", () => {
    expect(ROUND_STATUS_META.APPROVED_TITLE_SELECTED.label).toBe("Title Approved");
    expect(TITLE_STATUS_META.REJECTED.label).toBe("Rejected");
    expect(formatPdfSize(2048)).toBe("2 KB");
    expect(formatPdfSize(2 * 1024 * 1024)).toBe("2.00 MB");

    const emptySlots = buildDraftSlotsFromRound(null);
    expect(emptySlots.length).toBe(3);
    expect(emptySlots.map((s) => s.slotIndex)).toEqual([1, 2, 3]);
  });
});
