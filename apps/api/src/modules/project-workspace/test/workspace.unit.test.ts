import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  DocumentStatus,
  DocumentType,
  UserRole,
} from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  ensureWorkspaceUploadsDir,
  hasPdfSignature,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import {
  workspaceMutationRepository,
  workspaceQueryRepository,
} from "../repository/index.js";
import {
  listWorkspacesQuerySchema,
  registerRepoBodySchema,
  updateDocumentStatusBodySchema,
  uploadDocumentBodySchema,
} from "../schemas/workspace.schema.js";
import {
  workspaceDocumentService,
  workspaceRepositoryService,
} from "../services/index.js";

const LEADER_CTX = {
  actorId: "11111111-1111-4111-8111-111111111111",
  actorRole: UserRole.STUDENT,
  ipAddress: null,
  userAgent: null,
};

const MEMBER_CTX = {
  actorId: "11111111-1111-4111-8111-222222222222",
  actorRole: UserRole.STUDENT,
  ipAddress: null,
  userAgent: null,
};

const ADVISOR_CTX = {
  actorId: "33333333-3333-4333-8333-333333333333",
  actorRole: UserRole.ADVISOR,
  ipAddress: null,
  userAgent: null,
};

const DEPT_HEAD_CTX = {
  actorId: "44444444-4444-4444-8444-444444444444",
  actorRole: UserRole.DEPARTMENT_HEAD,
  ipAddress: null,
  userAgent: null,
};

const GROUP_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const DOC_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const VERSION_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

function makeActiveGroup() {
  return {
    id: GROUP_ID,
    name: "Group Gamma (SE-G3)",
    isActive: true,
    academicCycle: { id: "cyc-1", name: "2026/2027" },
    members: [
      { isLeader: true, student: { userId: LEADER_CTX.actorId } },
      { isLeader: false, student: { userId: MEMBER_CTX.actorId } },
    ],
    advisorAssignments: [{ advisor: { userId: ADVISOR_CTX.actorId } }],
  };
}

function makeDocumentRecord(status: DocumentStatus = DocumentStatus.DRAFT) {
  const now = new Date();
  return {
    id: DOC_ID,
    groupId: GROUP_ID,
    type: DocumentType.SRS,
    status,
    currentVersionId: VERSION_ID,
    submittedAt: status === DocumentStatus.DRAFT ? null : now,
    createdAt: now,
    updatedAt: now,
    group: {
      id: GROUP_ID,
      name: "Group Gamma (SE-G3)",
      isActive: true,
      academicCycle: { id: "cyc-1", name: "2026/2027" },
    },
    currentVersion: {
      id: VERSION_ID,
      documentId: DOC_ID,
      versionNumber: 1,
      fileName: "gamma-srs.pdf",
      filePath: "workspace/gamma-srs.pdf",
      mimeType: "application/pdf",
      fileSizeBytes: 2048,
      uploadedById: LEADER_CTX.actorId,
      note: "Initial SRS",
      uploadedAt: now,
      uploadedBy: {
        id: LEADER_CTX.actorId,
        firstName: "Natnael",
        lastName: "Mekonnen",
        studentId: "UGR/1007/14",
      },
    },
    versions: [
      {
        id: VERSION_ID,
        documentId: DOC_ID,
        versionNumber: 1,
        fileName: "gamma-srs.pdf",
        filePath: "workspace/gamma-srs.pdf",
        mimeType: "application/pdf",
        fileSizeBytes: 2048,
        uploadedById: LEADER_CTX.actorId,
        note: "Initial SRS",
        uploadedAt: now,
        uploadedBy: {
          id: LEADER_CTX.actorId,
          firstName: "Natnael",
          lastName: "Mekonnen",
          studentId: "UGR/1007/14",
        },
      },
    ],
  };
}

async function createTempPdf(valid = true, inWorkspaceDir = false) {
  const dir = inWorkspaceDir
    ? await fs.mkdtemp(path.join(ensureWorkspaceUploadsDir(), "vitest-"))
    : await fs.mkdtemp(path.join(os.tmpdir(), "fypms-ws-test-"));
  const filePath = path.join(dir, valid ? "srs.pdf" : "fake.pdf");
  await fs.writeFile(
    filePath,
    Buffer.from(valid ? "%PDF-1.7\n%workspace-srs" : "not-a-pdf-content"),
  );
  return {
    dir,
    file: {
      path: filePath,
      originalname: "gamma-srs.pdf",
      size: 128,
      mimetype: "application/pdf",
    } as Express.Multer.File,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Module 5 Unit Tests — Schemas & File Utilities", () => {
  test("registerRepoBodySchema accepts valid owner/repo GitHub URLs and rejects invalid ones", () => {
    expect(
      registerRepoBodySchema.safeParse({ url: "https://github.com/user/repo" })
        .success,
    ).toBe(true);
    expect(
      registerRepoBodySchema.safeParse({
        url: "https://github.com/org/project-name",
      }).success,
    ).toBe(true);
    expect(
      registerRepoBodySchema.safeParse({ url: "https://github.com/only-owner" })
        .success,
    ).toBe(false);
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

  test("uploadDocumentBodySchema & updateDocumentStatusBodySchema validate mode and review rules", () => {
    expect(uploadDocumentBodySchema.safeParse({}).success).toBe(true);
    expect(
      uploadDocumentBodySchema.safeParse({
        note: "Version 2 fixes",
        submitMode: "DRAFT",
      }).success,
    ).toBe(true);
    expect(
      uploadDocumentBodySchema.safeParse({ note: "x".repeat(501) }).success,
    ).toBe(false);

    expect(
      updateDocumentStatusBodySchema.safeParse({ status: "APPROVED" }).success,
    ).toBe(true);
    expect(
      updateDocumentStatusBodySchema.safeParse({ status: "REVISION_REQUESTED" })
        .success,
    ).toBe(false);
    expect(
      updateDocumentStatusBodySchema.safeParse({
        status: "REVISION_REQUESTED",
        comment: "Clarify non-functional requirements",
      }).success,
    ).toBe(true);
    expect(listWorkspacesQuerySchema.safeParse({ page: "1" }).success).toBe(
      true,
    );
  });

  test("hasPdfSignature validates PDF magic bytes for workspace documents", async () => {
    const valid = await createTempPdf(true, true);
    const invalid = await createTempPdf(false);
    try {
      expect(await hasPdfSignature(valid.file.path)).toBe(true);
      expect(await hasPdfSignature(invalid.file.path)).toBe(false);
    } finally {
      await fs.rm(valid.dir, { recursive: true, force: true });
      await fs.rm(invalid.dir, { recursive: true, force: true });
    }
  });

  test("resolveSafeUploadPath and sanitizeDownloadFilename guard file paths", () => {
    const valid = resolveSafeUploadPath("workspace/srs-doc.pdf");
    expect(
      valid.endsWith(path.join("uploads", "workspace", "srs-doc.pdf")),
    ).toBe(true);
    expect(() => resolveSafeUploadPath("../../etc/passwd")).toThrow();
    expect(sanitizeDownloadFilename("SRS Report v2.pdf")).toBe(
      "SRS Report v2.pdf",
    );
    expect(sanitizeDownloadFilename("../../../etc/passwd")).toBe("passwd.pdf");
  });
});

describe("Module 5 Unit Tests — Drafts, Prerequisites, Review & Access Control", () => {
  test("getGroupWorkspace locks upload when proposal is not approved and hides drafts from advisor", async () => {
    vi.spyOn(workspaceQueryRepository, "findActiveGroup").mockResolvedValue(
      makeActiveGroup() as never,
    );
    vi.spyOn(
      workspaceQueryRepository,
      "findApprovedProposalByGroup",
    ).mockResolvedValue(null);
    const docsSpy = vi
      .spyOn(workspaceQueryRepository, "findDocumentsByGroup")
      .mockResolvedValue([]);
    vi.spyOn(
      workspaceQueryRepository,
      "findRepositoryByGroup",
    ).mockResolvedValue(null);

    const studentWs = await workspaceDocumentService.getGroupWorkspace(
      GROUP_ID,
      LEADER_CTX,
    );
    expect(studentWs.isLeader).toBe(true);
    expect(studentWs.hasApprovedProposal).toBe(false);
    expect(studentWs.canUpload).toBe(false);
    expect(studentWs.lockReason).toBeTruthy();
    expect(docsSpy).toHaveBeenCalledWith(GROUP_ID, true);

    await workspaceDocumentService.getGroupWorkspace(GROUP_ID, ADVISOR_CTX);
    expect(docsSpy).toHaveBeenLastCalledWith(GROUP_ID, false);
  });

  test("uploadDocumentVersion defaults to DRAFT, blocks duplicate drafts, and enforces leader + approved proposal", async () => {
    vi.spyOn(workspaceQueryRepository, "findActiveGroup").mockResolvedValue(
      makeActiveGroup() as never,
    );
    vi.spyOn(
      workspaceQueryRepository,
      "findApprovedProposalByGroup",
    ).mockResolvedValue({ id: "prop-1", status: "APPROVED" });
    vi.spyOn(
      workspaceQueryRepository,
      "findDocumentByGroupAndType",
    ).mockResolvedValueOnce(null);
    const uploadSpy = vi
      .spyOn(workspaceMutationRepository, "uploadDocumentVersion")
      .mockResolvedValue(makeDocumentRecord(DocumentStatus.DRAFT) as never);

    const valid = await createTempPdf(true, true);
    try {
      const created = await workspaceDocumentService.uploadDocumentVersion(
        GROUP_ID,
        DocumentType.SRS,
        valid.file,
        "Initial draft",
        undefined,
        LEADER_CTX,
      );
      expect(created.status).toBe(DocumentStatus.DRAFT);
      expect(uploadSpy).toHaveBeenCalledWith(
        expect.objectContaining({ initialStatus: "DRAFT" }),
      );

      vi.spyOn(
        workspaceQueryRepository,
        "findDocumentByGroupAndType",
      ).mockResolvedValueOnce(makeDocumentRecord(DocumentStatus.DRAFT) as never);
      await expect(
        workspaceDocumentService.uploadDocumentVersion(
          GROUP_ID,
          DocumentType.SRS,
          valid.file,
          undefined,
          undefined,
          LEADER_CTX,
        ),
      ).rejects.toBeInstanceOf(BadRequestError);
    } finally {
      await fs.rm(valid.dir, { recursive: true, force: true });
    }
  });

  test("submitDraftDocument and deleteDraftDocument enforce DRAFT status and leader access", async () => {
    vi.spyOn(workspaceQueryRepository, "findActiveGroup").mockResolvedValue(
      makeActiveGroup() as never,
    );
    vi.spyOn(
      workspaceQueryRepository,
      "findApprovedProposalByGroup",
    ).mockResolvedValue({ id: "prop-1", status: "APPROVED" });

    await expect(
      workspaceDocumentService.submitDraftDocument(
        GROUP_ID,
        DocumentType.SRS,
        MEMBER_CTX,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);

    vi.spyOn(
      workspaceQueryRepository,
      "findDocumentByGroupAndType",
    ).mockResolvedValueOnce(makeDocumentRecord(DocumentStatus.DRAFT) as never);
    vi.spyOn(
      workspaceMutationRepository,
      "submitDraftDocument",
    ).mockResolvedValue(makeDocumentRecord(DocumentStatus.SUBMITTED) as never);

    const submitted = await workspaceDocumentService.submitDraftDocument(
      GROUP_ID,
      DocumentType.SRS,
      LEADER_CTX,
    );
    expect(submitted.status).toBe(DocumentStatus.SUBMITTED);

    vi.spyOn(
      workspaceQueryRepository,
      "findDocumentByGroupAndType",
    ).mockResolvedValueOnce(
      makeDocumentRecord(DocumentStatus.SUBMITTED) as never,
    );
    await expect(
      workspaceDocumentService.deleteDraftDocument(
        GROUP_ID,
        DocumentType.SRS,
        LEADER_CTX,
      ),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  test("updateDocumentStatus blocks unassigned advisors and draft documents, while allowing assigned advisor", async () => {
    const unassignedAdvisor = {
      ...ADVISOR_CTX,
      actorId: "99999999-9999-4999-8999-999999999999",
    };
    vi.spyOn(workspaceQueryRepository, "findActiveGroup").mockResolvedValue(
      makeActiveGroup() as never,
    );

    await expect(
      workspaceDocumentService.updateDocumentStatus(
        GROUP_ID,
        DocumentType.SRS,
        { status: "APPROVED" },
        unassignedAdvisor,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);

    vi.spyOn(
      workspaceQueryRepository,
      "findDocumentByGroupAndType",
    ).mockResolvedValueOnce(makeDocumentRecord(DocumentStatus.DRAFT) as never);
    await expect(
      workspaceDocumentService.updateDocumentStatus(
        GROUP_ID,
        DocumentType.SRS,
        { status: "APPROVED" },
        ADVISOR_CTX,
      ),
    ).rejects.toBeInstanceOf(BadRequestError);

    vi.spyOn(
      workspaceQueryRepository,
      "findDocumentByGroupAndType",
    ).mockResolvedValueOnce(
      makeDocumentRecord(DocumentStatus.SUBMITTED) as never,
    );
    vi.spyOn(
      workspaceMutationRepository,
      "updateDocumentStatus",
    ).mockResolvedValue(makeDocumentRecord(DocumentStatus.APPROVED) as never);

    const reviewed = await workspaceDocumentService.updateDocumentStatus(
      GROUP_ID,
      DocumentType.SRS,
      { status: "APPROVED", comment: "Looks solid" },
      ADVISOR_CTX,
    );
    expect(reviewed.status).toBe(DocumentStatus.APPROVED);
  });

  test("listWorkspaces scopes ADVISOR and hides drafts; registerOrUpdateRepository requires approved proposal", async () => {
    const listSpy = vi
      .spyOn(workspaceQueryRepository, "listWorkspaces")
      .mockResolvedValue({ items: [], total: 0 });

    await workspaceDocumentService.listWorkspaces(
      { page: 1, limit: 10, sortBy: "name", sortOrder: "asc" },
      ADVISOR_CTX,
    );
    expect(listSpy).toHaveBeenCalledWith(expect.anything(), ADVISOR_CTX.actorId);

    await workspaceDocumentService.listWorkspaces(
      { page: 1, limit: 10, sortBy: "name", sortOrder: "asc" },
      DEPT_HEAD_CTX,
    );
    expect(listSpy).toHaveBeenLastCalledWith(expect.anything(), undefined);

    vi.spyOn(workspaceQueryRepository, "findActiveGroup").mockResolvedValue(
      makeActiveGroup() as never,
    );
    vi.spyOn(
      workspaceQueryRepository,
      "findApprovedProposalByGroup",
    ).mockResolvedValueOnce(null);

    await expect(
      workspaceRepositoryService.registerOrUpdateRepository(
        GROUP_ID,
        "https://github.com/org/repo",
        LEADER_CTX,
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  test("getDocumentVersionFile blocks DRAFT access for advisors and throws NotFoundError when missing on disk", async () => {
    vi.spyOn(workspaceQueryRepository, "findVersionById").mockResolvedValueOnce({
      id: VERSION_ID,
      fileName: "srs.pdf",
      filePath: "/uploads/workspace/missing-file.pdf",
      mimeType: "application/pdf",
      document: {
        groupId: GROUP_ID,
        type: DocumentType.SRS,
        status: DocumentStatus.DRAFT,
      },
    } as never);

    await expect(
      workspaceDocumentService.getDocumentVersionFile(VERSION_ID, ADVISOR_CTX),
    ).rejects.toBeInstanceOf(ForbiddenError);

    vi.spyOn(workspaceQueryRepository, "findVersionById").mockResolvedValueOnce({
      id: VERSION_ID,
      fileName: "srs.pdf",
      filePath: "/uploads/workspace/missing-file.pdf",
      mimeType: "application/pdf",
      document: {
        groupId: GROUP_ID,
        type: DocumentType.SRS,
        status: DocumentStatus.SUBMITTED,
      },
    } as never);
    vi.spyOn(workspaceQueryRepository, "findActiveGroup").mockResolvedValue(
      makeActiveGroup() as never,
    );

    await expect(
      workspaceDocumentService.getDocumentVersionFile(VERSION_ID, ADVISOR_CTX),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
