import { promises as fs } from "node:fs";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import "dotenv/config";
import {
  TitleDecisionType,
  TitleRoundStatus,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import { resolveSafeUploadPath } from "../../../shared/index.js";
import {
  apiRequest,
  buildPdfForm,
  cleanupTitleE2eContext,
  createTitleE2eContext,
  SAMPLE_PDF_BYTES,
  type TitleE2eContext,
} from "./title-test.helper.js";

describe("Module 3 Validation & Workflow Tests — Rounds, Decisions & History", () => {
  let ctx: TitleE2eContext;

  beforeAll(async () => {
    ctx = await createTitleE2eContext();
  });

  afterAll(async () => {
    if (ctx) await cleanupTitleE2eContext(ctx);
    await prisma.$disconnect();
  });

  test("validates 3-title drafts, PDF replacement cleanup, reject-all resubmission, BR-06, and audit history", async () => {
    const partialRes = await apiRequest(ctx.baseUrl, "/rounds/draft", {
      method: "POST",
      token: ctx.tokens.leader,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titles: [
          { slotIndex: 1, title: "Smart Campus Attendance", description: "BLE attendance" },
          { slotIndex: 2, title: "FYP Workflow Portal", description: "Dept portal" },
        ],
      }),
    });
    expect(partialRes.status).toBe(200);
    const round1Id = ((await partialRes.json()) as { data: { round: { id: string } } }).data.round.id;

    await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/slots/1/file`, {
      method: "PUT",
      token: ctx.tokens.leader,
      body: buildPdfForm(SAMPLE_PDF_BYTES, "v1.pdf"),
    });
    const oldSlot1 = await prisma.projectTitle.findUniqueOrThrow({
      where: { roundId_slotIndex: { roundId: round1Id, slotIndex: 1 } },
    });
    await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/slots/1/file`, {
      method: "PUT",
      token: ctx.tokens.leader,
      body: buildPdfForm(SAMPLE_PDF_BYTES, "v2.pdf"),
    });
    await expect(
      fs.access(resolveSafeUploadPath(oldSlot1.filePath!)),
    ).rejects.toThrow();

    expect(
      (await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/submit`, { method: "POST", token: ctx.tokens.leader })).status,
    ).toBe(400);

    await apiRequest(ctx.baseUrl, "/rounds/draft", {
      method: "POST",
      token: ctx.tokens.leader,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titles: [
          { slotIndex: 1, title: "Smart Campus Attendance", description: "BLE attendance" },
          { slotIndex: 2, title: "FYP Workflow Portal", description: "Dept portal" },
          { slotIndex: 3, title: "Automated Lab Scheduler", description: "Lab scheduling" },
        ],
      }),
    });
    for (const slot of [2, 3]) {
      await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/slots/${slot}/file`, {
        method: "PUT",
        token: ctx.tokens.leader,
        body: buildPdfForm(SAMPLE_PDF_BYTES, `s${slot}.pdf`),
      });
    }
    const submit1 = await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/submit`, {
      method: "POST",
      token: ctx.tokens.leader,
    });
    expect(submit1.status).toBe(200);
    const round1Title1Id = ((await submit1.json()) as {
      data: { round: { titles: { id: string }[] } };
    }).data.round.titles[0]!.id;

    const blockedDraft = await apiRequest(ctx.baseUrl, "/rounds/draft", {
      method: "POST",
      token: ctx.tokens.leader,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titles: [{ slotIndex: 1, title: "New", description: "Desc" }],
      }),
    });
    expect(blockedDraft.status).toBe(409);

    await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/start-review`, {
      method: "PATCH",
      token: ctx.tokens.examiner,
    });
    expect(
      (
        await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/decision`, {
          method: "POST",
          token: ctx.tokens.examiner,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decisionType: TitleDecisionType.REJECTED_ALL }),
        })
      ).status,
    ).toBe(400);

    const rejectAll = await apiRequest(ctx.baseUrl, `/rounds/${round1Id}/decision`, {
      method: "POST",
      token: ctx.tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decisionType: TitleDecisionType.REJECTED_ALL,
        feedback: "Clarify novelty across all three titles.",
        titleReviews: [{ titleId: round1Title1Id, comment: "Duplicate" }],
      }),
    });
    expect(rejectAll.status).toBe(200);

    const r2Draft = await apiRequest(ctx.baseUrl, "/rounds/draft", {
      method: "POST",
      token: ctx.tokens.leader,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titles: [
          { slotIndex: 1, title: "Adaptive Exam Proctoring", description: "ML proctor" },
          { slotIndex: 2, title: "Distributed Thesis Archive", description: "Archive" },
          { slotIndex: 3, title: "IoT Microgrid Monitor", description: "Monitor" },
        ],
      }),
    });
    const r2Json = (await r2Draft.json()) as {
      data: { round: { id: string; roundNumber: number; titles: { id: string }[] } };
    };
    expect(r2Json.data.round.roundNumber).toBe(2);
    for (const slot of [1, 2, 3]) {
      await apiRequest(ctx.baseUrl, `/rounds/${r2Json.data.round.id}/slots/${slot}/file`, {
        method: "PUT",
        token: ctx.tokens.leader,
        body: buildPdfForm(SAMPLE_PDF_BYTES, `r2-${slot}.pdf`),
      });
    }
    await apiRequest(ctx.baseUrl, `/rounds/${r2Json.data.round.id}/submit`, {
      method: "POST",
      token: ctx.tokens.leader,
    });

    expect(
      (
        await apiRequest(ctx.baseUrl, `/rounds/${r2Json.data.round.id}/decision`, {
          method: "POST",
          token: ctx.tokens.examiner,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decisionType: TitleDecisionType.APPROVED,
            selectedTitleId: round1Title1Id,
          }),
        })
      ).status,
    ).toBe(400);

    const approveR2 = await apiRequest(ctx.baseUrl, `/rounds/${r2Json.data.round.id}/decision`, {
      method: "POST",
      token: ctx.tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: r2Json.data.round.titles[1]!.id,
        feedback: "Approved for proposal phase.",
      }),
    });
    expect(approveR2.status).toBe(200);
    const approveJson = (await approveR2.json()) as {
      data: { round: { status: TitleRoundStatus } };
    };
    expect(approveJson.data.round.status).toBe(TitleRoundStatus.APPROVED_TITLE_SELECTED);

    expect(
      (
        await apiRequest(ctx.baseUrl, `/rounds/${r2Json.data.round.id}/decision`, {
          method: "POST",
          token: ctx.tokens.examiner,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decisionType: TitleDecisionType.REJECTED_ALL,
            feedback: "Attempted re-decision",
          }),
        })
      ).status,
    ).toBe(409);

    expect(
      (await apiRequest(ctx.baseUrl, "/monitoring", { token: ctx.tokens.deptHead })).status,
    ).toBe(200);
    const advisorRes = await apiRequest(ctx.baseUrl, `/groups/${ctx.groupId}/approved`, {
      token: ctx.tokens.advisor,
    });
    const advisorJson = (await advisorRes.json()) as {
      data: { approvedTitle: { title: string } | null };
    };
    expect(advisorJson.data.approvedTitle?.title).toBe("Distributed Thesis Archive");
  });
});
