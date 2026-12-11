import { afterAll, beforeAll, describe, expect, test } from "vitest";
import "dotenv/config";
import { TitleDecisionType } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import {
  apiRequest,
  buildPdfForm,
  cleanupTitleE2eContext,
  createTitleE2eContext,
  SAMPLE_PDF_BYTES,
  type TitleE2eContext,
} from "./title-test.helper.js";

describe("Module 3 Security Tests — Auth, RBAC, Privacy & File Hardening", () => {
  let ctx: TitleE2eContext;

  beforeAll(async () => {
    ctx = await createTitleE2eContext();
  });

  afterAll(async () => {
    if (ctx) await cleanupTitleE2eContext(ctx);
    await prisma.$disconnect();
  });

  test("enforces authentication, first-login completion, and role-based boundaries", async () => {
    expect((await apiRequest(ctx.baseUrl, "/my-group")).status).toBe(401);

    expect(
      (await apiRequest(ctx.baseUrl, "/my-group", { token: ctx.tokens.unboardedStudent })).status,
    ).toBe(403);

    const memberDraft = await apiRequest(ctx.baseUrl, "/rounds/draft", {
      method: "POST",
      token: ctx.tokens.member,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titles: [{ slotIndex: 1, title: "Member Title", description: "Desc" }],
      }),
    });
    expect(memberDraft.status).toBe(403);

    for (const token of [ctx.tokens.superAdmin, ctx.tokens.deptHead, ctx.tokens.proposal]) {
      expect((await apiRequest(ctx.baseUrl, "/rounds", { token })).status).toBe(403);
    }
  });

  test("rejects spoofed PDFs, wrong extensions, oversized files, and never leaks internal filePath", async () => {
    const draftRes = await apiRequest(ctx.baseUrl, "/rounds/draft", {
      method: "POST",
      token: ctx.tokens.leader,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titles: [
          { slotIndex: 1, title: "Security Test Title 1", description: "Scope 1" },
          { slotIndex: 2, title: "Security Test Title 2", description: "Scope 2" },
          { slotIndex: 3, title: "Security Test Title 3", description: "Scope 3" },
        ],
      }),
    });
    expect(draftRes.status).toBe(200);
    const draftBody = (await draftRes.json()) as {
      data: { round: { id: string; titles: { id: string }[] } };
    };
    const roundId = draftBody.data.round.id;
    const title1Id = draftBody.data.round.titles[0]!.id;

    const spoofedRes = await apiRequest(ctx.baseUrl, `/rounds/${roundId}/slots/1/file`, {
      method: "PUT",
      token: ctx.tokens.leader,
      body: buildPdfForm(Buffer.from("MZ-executable-content"), "evil.pdf"),
    });
    expect(spoofedRes.status).toBe(400);

    const docxRes = await apiRequest(ctx.baseUrl, `/rounds/${roundId}/slots/1/file`, {
      method: "PUT",
      token: ctx.tokens.leader,
      body: buildPdfForm(
        SAMPLE_PDF_BYTES,
        "notes.docx",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
    });
    expect(docxRes.status).toBe(400);

    const hugePdf = Buffer.alloc(10 * 1024 * 1024 + 64, 0x20);
    SAMPLE_PDF_BYTES.copy(hugePdf, 0);
    const hugeRes = await apiRequest(ctx.baseUrl, `/rounds/${roundId}/slots/1/file`, {
      method: "PUT",
      token: ctx.tokens.leader,
      body: buildPdfForm(hugePdf, "oversized.pdf"),
    });
    expect(hugeRes.status).toBe(400);

    for (const slot of [1, 2, 3]) {
      const up = await apiRequest(ctx.baseUrl, `/rounds/${roundId}/slots/${slot}/file`, {
        method: "PUT",
        token: ctx.tokens.leader,
        body: buildPdfForm(SAMPLE_PDF_BYTES, `slot${slot}.pdf`),
      });
      expect(up.status).toBe(200);
      const upJson = (await up.json()) as {
        data: { round: { titles: Record<string, unknown>[] } };
      };
      for (const t of upJson.data.round.titles) {
        expect("filePath" in t).toBe(false);
      }
    }

    expect(
      (await apiRequest(ctx.baseUrl, `/rounds/${roundId}`, { token: ctx.tokens.outsider })).status,
    ).toBe(403);
    expect(
      (await apiRequest(ctx.baseUrl, `/files/${title1Id}`, { token: ctx.tokens.outsider })).status,
    ).toBe(403);

    expect(
      (await apiRequest(ctx.baseUrl, `/rounds/${roundId}`, { token: ctx.tokens.examiner })).status,
    ).toBe(403);

    expect(
      (await apiRequest(ctx.baseUrl, `/rounds/${roundId}/submit`, { method: "POST", token: ctx.tokens.leader })).status,
    ).toBe(200);

    const selfApprove = await apiRequest(ctx.baseUrl, `/rounds/${roundId}/decision`, {
      method: "POST",
      token: ctx.tokens.leader,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: title1Id,
      }),
    });
    expect(selfApprove.status).toBe(403);

    const approve = await apiRequest(ctx.baseUrl, `/rounds/${roundId}/decision`, {
      method: "POST",
      token: ctx.tokens.examiner,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decisionType: TitleDecisionType.APPROVED,
        selectedTitleId: title1Id,
      }),
    });
    expect(approve.status).toBe(200);

    const fileRes = await apiRequest(ctx.baseUrl, `/files/${title1Id}`, {
      token: ctx.tokens.proposal,
    });
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers.get("x-content-type-options")).toBe("nosniff");

    const title2Id = draftBody.data.round.titles[1]!.id;
    expect(
      (await apiRequest(ctx.baseUrl, `/files/${title2Id}`, { token: ctx.tokens.proposal })).status,
    ).toBe(403);
  });
});
