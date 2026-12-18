import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import { UserRole } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  hasPdfSignature,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import {
  proposalMutationRepository,
  proposalQueryRepository,
} from "../repository/index.js";
import {
  listProposalsSchema,
  submitProposalSchema,
  submitReviewSchema,
} from "../schemas/index.js";
import {
  proposalReviewService,
  proposalSubmissionService,
} from "../services/index.js";

const STUDENT_CTX = {
  actorId: "11111111-1111-4111-8111-111111111111",
  actorRole: UserRole.STUDENT,
  ipAddress: null,
  userAgent: null,
};

const ADVISOR_CTX = {
  actorId: "22222222-2222-4222-8222-222222222222",
  actorRole: UserRole.ADVISOR,
  ipAddress: null,
  userAgent: null,
};

const COMMITTEE_CTX = {
  actorId: "33333333-3333-4333-8333-333333333333",
  actorRole: UserRole.PROPOSAL_COMMITTEE,
  ipAddress: null,
  userAgent: null,
};

function makeProposalRecord(overrides: Record<string, unknown> = {}) {
  const now = new Date();
  return {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    groupId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    studentId: STUDENT_CTX.actorId,
    approvedTitleId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    status: "PENDING_REVIEW" as const,
    currentVersionId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    submittedAt: now,
    lastReviewedAt: null,
    approvedAt: null,
    approvedByReviewId: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    _count: { versions: 1, reviews: 0 },
    versions: [
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        proposalId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        versionNumber: 1,
        fileUrl: "proposals/demo.pdf",
        fileName: "proposal.pdf",
        fileSize: 1024,
        fileMimeType: "application/pdf",
        uploadedById: STUDENT_CTX.actorId,
        status: "PENDING_REVIEW" as const,
        uploadedAt: now,
        uploadedBy: {
          id: STUDENT_CTX.actorId,
          firstName: "Natnael",
          lastName: "Mekonnen",
          username: "student7",
        },
      },
    ],
    reviews: [],
    student: {
      id: STUDENT_CTX.actorId,
      firstName: "Natnael",
      lastName: "Mekonnen",
      username: "student7",
      studentId: "UGR/1007/14",
    },
    currentVersion: {
      id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      proposalId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      versionNumber: 1,
      fileUrl: "proposals/demo.pdf",
      fileName: "proposal.pdf",
      fileSize: 1024,
      fileMimeType: "application/pdf",
      uploadedById: STUDENT_CTX.actorId,
      status: "PENDING_REVIEW" as const,
      uploadedAt: now,
      uploadedBy: {
        id: STUDENT_CTX.actorId,
        firstName: "Natnael",
        lastName: "Mekonnen",
        username: "student7",
      },
    },
    ...overrides,
  };
}

async function createTempPdfFile(valid = true) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "fypms-prop-test-"));
  const filePath = path.join(dir, valid ? "valid.pdf" : "fake.pdf");
  await fs.writeFile(
    filePath,
    Buffer.from(valid ? "%PDF-1.4\n%test-proposal" : "plain-text-not-pdf"),
  );
  return {
    dir,
    file: {
      path: filePath,
      originalname: "proposal.pdf",
      size: 128,
      mimetype: "application/pdf",
    } as Express.Multer.File,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Module 4 Unit Tests — Schemas & File Security", () => {
  test("submitProposalSchema validates submitMode and optional approvedTitleId", () => {
    expect(submitProposalSchema.body.safeParse({}).success).toBe(true);
    expect(
      submitProposalSchema.body.safeParse({
        submitMode: "DRAFT",
        approvedTitleId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      }).success,
    ).toBe(true);
    expect(
      submitProposalSchema.body.safeParse({ submitMode: "INVALID" }).success,
    ).toBe(false);
  });

  test("submitReviewSchema validates decisions and listProposalsSchema includes DRAFT", () => {
    expect(
      submitReviewSchema.body.safeParse({
        versionId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        decision: "REQUEST_REVISION",
        requiredCorrections: "Expand methodology section",
      }).success,
    ).toBe(true);
    expect(
      listProposalsSchema.query.safeParse({ status: "DRAFT", search: "Alpha" })
        .success,
    ).toBe(true);
  });

  test("PDF signature and safe upload path helpers guard against spoofed files and traversal", async () => {
    const { dir, file } = await createTempPdfFile(true);
    const fake = await createTempPdfFile(false);
    try {
      expect(await hasPdfSignature(file.path)).toBe(true);
      expect(await hasPdfSignature(fake.file.path)).toBe(false);
      expect(() => resolveSafeUploadPath("../../etc/passwd")).toThrow();
      expect(sanitizeDownloadFilename("../my proposal?.pdf")).toBe(
        "my proposal_.pdf",
      );
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
      await fs.rm(fake.dir, { recursive: true, force: true });
    }
  });
});

describe("Module 4 Unit Tests — Prerequisites, Draft, File Update & Soft Delete", () => {
  test("getMyPrerequisites blocks when no approved title exists and allows leader with approved title", async () => {
    vi.spyOn(proposalQueryRepository, "findActiveStudentGroup").mockResolvedValue({
      isLeader: true,
      group: {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        name: "Group Gamma",
        academicCycle: { id: "cyc-1", name: "2026/2027" },
        members: [{ isLeader: true, student: { userId: STUDENT_CTX.actorId } }],
      } as never,
    });
    vi.spyOn(
      proposalQueryRepository,
      "findApprovedTitleForGroup",
    ).mockResolvedValueOnce(null);
    vi.spyOn(proposalQueryRepository, "findProposalForGroup").mockResolvedValue(
      null,
    );

    const blocked = await proposalSubmissionService.getMyPrerequisites(STUDENT_CTX);
    expect(blocked.canSubmit).toBe(false);
    expect(blocked.approvedTitle).toBeNull();

    vi.spyOn(
      proposalQueryRepository,
      "findApprovedTitleForGroup",
    ).mockResolvedValueOnce({
      id: "round-1",
      roundNumber: 1,
      decision: {
        decidedAt: new Date(),
        selectedTitle: {
          id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          title: "FYPMS",
          description: "Desc",
        },
      },
    } as never);

    const ready = await proposalSubmissionService.getMyPrerequisites(STUDENT_CTX);
    expect(ready.canSubmit).toBe(true);
    expect(ready.approvedTitle?.title).toBe("FYPMS");
  });

  test("submitProposal rejects non-PDF bytes and cleans up the uploaded file", async () => {
    const fake = await createTempPdfFile(false);
    try {
      await expect(
        proposalSubmissionService.submitProposal(
          undefined,
          "DRAFT",
          fake.file,
          STUDENT_CTX,
        ),
      ).rejects.toBeInstanceOf(BadRequestError);
      await expect(fs.access(fake.file.path)).rejects.toThrow();
    } finally {
      await fs.rm(fake.dir, { recursive: true, force: true });
    }
  });

  test("updateProposalFile and softDeleteProposal are blocked once a proposal has been reviewed", async () => {
    const reviewed = makeProposalRecord({
      status: "REVISION_REQUESTED",
      _count: { versions: 1, reviews: 1 },
    });
    vi.spyOn(proposalQueryRepository, "findById").mockResolvedValue(
      reviewed as never,
    );
    vi.spyOn(proposalQueryRepository, "findActiveStudentGroup").mockResolvedValue({
      isLeader: true,
      group: {
        id: reviewed.groupId,
        name: "Group Gamma",
        academicCycle: { id: "cyc-1", name: "2026/2027" },
        members: [{ isLeader: true, student: { userId: STUDENT_CTX.actorId } }],
      } as never,
    });

    const valid = await createTempPdfFile(true);
    try {
      await expect(
        proposalSubmissionService.updateProposalFile(
          reviewed.id,
          valid.file,
          STUDENT_CTX,
        ),
      ).rejects.toBeInstanceOf(BadRequestError);
      await expect(
        proposalSubmissionService.softDeleteProposal(reviewed.id, STUDENT_CTX),
      ).rejects.toBeInstanceOf(BadRequestError);
    } finally {
      await fs.rm(valid.dir, { recursive: true, force: true });
    }
  });

  test("softDeleteProposal marks deletedAt and logs audit for drafts", async () => {
    const draft = makeProposalRecord({ status: "DRAFT" });
    vi.spyOn(proposalQueryRepository, "findById").mockResolvedValue(
      draft as never,
    );
    vi.spyOn(proposalQueryRepository, "findActiveStudentGroup").mockResolvedValue({
      isLeader: true,
      group: {
        id: draft.groupId,
        name: "Group Gamma",
        academicCycle: { id: "cyc-1", name: "2026/2027" },
        members: [{ isLeader: true, student: { userId: STUDENT_CTX.actorId } }],
      } as never,
    });
    const deleteSpy = vi
      .spyOn(proposalMutationRepository, "softDelete")
      .mockResolvedValue({ id: draft.id, deletedAt: new Date() });
    const auditSpy = vi
      .spyOn(prisma.auditLog, "create")
      .mockResolvedValue({} as never);

    const res = await proposalSubmissionService.softDeleteProposal(
      draft.id,
      STUDENT_CTX,
    );
    expect(deleteSpy).toHaveBeenCalledWith(draft.id);
    expect(auditSpy).toHaveBeenCalledTimes(1);
    expect(res.deletedAt).toBeInstanceOf(Date);
  });
});

describe("Module 4 Unit Tests — Advisor Scoping & Committee RBAC", () => {
  test("listProposals scopes ADVISOR strictly to assigned groups and hides drafts", async () => {
    const advisorScopeSpy = vi
      .spyOn(proposalQueryRepository, "findAdvisorScope")
      .mockResolvedValue({
        groupIds: ["bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"],
        memberUserIds: [STUDENT_CTX.actorId],
      });
    const findManySpy = vi
      .spyOn(proposalQueryRepository, "findMany")
      .mockResolvedValue({ items: [], total: 0 });
    vi.spyOn(proposalQueryRepository, "findContextMaps").mockResolvedValue({
      groupMap: new Map(),
      titleMap: new Map(),
    });

    await proposalReviewService.listProposals(
      { page: 1, limit: 10, sortBy: "submittedAt", sortOrder: "desc" },
      ADVISOR_CTX,
    );

    expect(advisorScopeSpy).toHaveBeenCalledWith(ADVISOR_CTX.actorId);
    expect(findManySpy).toHaveBeenCalledWith(
      expect.anything(),
      {
        groupIds: ["bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"],
        memberUserIds: [STUDENT_CTX.actorId],
      },
      false,
    );
  });

  test("getProposalById blocks unassigned advisor and hides DRAFT from committee", async () => {
    const draft = makeProposalRecord({ status: "DRAFT" });
    vi.spyOn(proposalQueryRepository, "findById").mockResolvedValueOnce(
      draft as never,
    );
    await expect(
      proposalReviewService.getProposalById(draft.id, COMMITTEE_CTX),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const submitted = makeProposalRecord({ status: "PENDING_REVIEW" });
    vi.spyOn(proposalQueryRepository, "findById").mockResolvedValueOnce(
      submitted as never,
    );
    vi.spyOn(
      proposalQueryRepository,
      "isAdvisorAssignedToGroup",
    ).mockResolvedValueOnce(false);

    await expect(
      proposalReviewService.getProposalById(submitted.id, ADVISOR_CTX),
    ).rejects.toBeInstanceOf(ForbiddenError);

    vi.spyOn(proposalQueryRepository, "findById").mockResolvedValueOnce(null);
    await expect(
      proposalReviewService.getProposalById(submitted.id, ADVISOR_CTX),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  test("submitReview blocks non-review roles and unassigned advisors, while allowing assigned advisors and committee", async () => {
    await expect(
      proposalReviewService.submitReview(
        "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        {
          versionId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
          reviewerId: STUDENT_CTX.actorId,
          decision: "APPROVE",
        },
        STUDENT_CTX,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const pending = makeProposalRecord({ status: "PENDING_REVIEW" });
    vi.spyOn(proposalQueryRepository, "findById").mockResolvedValue(
      pending as never,
    );

    vi.spyOn(
      proposalQueryRepository,
      "isAdvisorAssignedToGroup",
    ).mockResolvedValueOnce(false);

    await expect(
      proposalReviewService.submitReview(
        pending.id,
        {
          versionId: pending.currentVersionId,
          reviewerId: ADVISOR_CTX.actorId,
          decision: "APPROVE",
        },
        ADVISOR_CTX,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);

    vi.spyOn(
      proposalQueryRepository,
      "isAdvisorAssignedToGroup",
    ).mockResolvedValueOnce(true);
    const createReviewSpy = vi
      .spyOn(proposalMutationRepository, "createReview")
      .mockResolvedValue({
        id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        proposalId: pending.id,
        versionId: pending.currentVersionId,
        reviewerId: ADVISOR_CTX.actorId,
        decision: "APPROVE",
        comments: "Approved by advisor",
        requiredCorrections: null,
        reviewedAt: new Date(),
        reviewer: {
          id: ADVISOR_CTX.actorId,
          firstName: "Dr.",
          lastName: "Advisor",
          username: "advisor1",
          role: UserRole.ADVISOR,
        },
        version: {
          id: pending.currentVersionId,
          versionNumber: 1,
          fileName: "proposal.pdf",
        },
      } as never);
    const auditSpy = vi
      .spyOn(prisma.auditLog, "create")
      .mockResolvedValue({} as never);

    const advisorResult = await proposalReviewService.submitReview(
      pending.id,
      {
        versionId: pending.currentVersionId,
        reviewerId: ADVISOR_CTX.actorId,
        decision: "APPROVE",
        comments: "Approved by advisor",
      },
      ADVISOR_CTX,
    );

    expect(createReviewSpy).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenCalledTimes(1);
    expect(advisorResult.decision).toBe("APPROVE");

    await expect(
      proposalReviewService.submitReview(
        pending.id,
        {
          versionId: pending.currentVersionId,
          reviewerId: COMMITTEE_CTX.actorId,
          decision: "REQUEST_REVISION",
        },
        COMMITTEE_CTX,
      ),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
