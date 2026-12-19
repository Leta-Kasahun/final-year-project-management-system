import type { DocumentStatus, DocumentType, Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import { NotFoundError } from "../../../shared/index.js";
import {
  projectDocumentInclude,
  repositoryReferenceInclude,
  type ProjectDocumentRecord,
  type RepositoryReferenceRecord,
} from "./workspace.selects.js";

interface AuditWriteInput {
  readonly actorId: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly metadata?: Prisma.InputJsonValue;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

async function writeAudit(
  tx: Prisma.TransactionClient,
  audit: AuditWriteInput,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorId: audit.actorId,
      action: audit.action,
      entityType: audit.entityType,
      entityId: audit.entityId,
      ...(audit.metadata !== undefined ? { metadata: audit.metadata } : {}),
      ipAddress: audit.ipAddress,
      userAgent: audit.userAgent,
    },
  });
}

export const workspaceMutationRepository = {
  async uploadDocumentVersion(params: {
    groupId: string;
    type: DocumentType;
    initialStatus?: "DRAFT" | "SUBMITTED";
    fileName: string;
    filePath: string;
    mimeType: string;
    fileSizeBytes: number;
    uploadedById: string;
    note: string | undefined;
    audit: AuditWriteInput;
  }): Promise<ProjectDocumentRecord> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "ProjectGroup" WHERE "id" = ${params.groupId}::uuid FOR UPDATE
      `;

      const existingDoc = await tx.projectDocument.findUnique({
        where: { groupId_type: { groupId: params.groupId, type: params.type } },
        select: { id: true, submittedAt: true },
      });

      const targetStatus: DocumentStatus = existingDoc
        ? "SUBMITTED"
        : (params.initialStatus ?? "SUBMITTED");

      let docId: string;
      let firstSubmittedAt: Date | null;

      if (existingDoc) {
        docId = existingDoc.id;
        firstSubmittedAt = existingDoc.submittedAt ?? new Date();
      } else {
        const created = await tx.projectDocument.create({
          data: {
            groupId: params.groupId,
            type: params.type,
            status: targetStatus,
          },
          select: { id: true },
        });
        docId = created.id;
        firstSubmittedAt = targetStatus === "DRAFT" ? null : new Date();
      }

      const aggregate = await tx.documentVersion.aggregate({
        where: { documentId: docId },
        _max: { versionNumber: true },
      });
      const nextVersionNumber = (aggregate._max.versionNumber ?? 0) + 1;

      const version = await tx.documentVersion.create({
        data: {
          documentId: docId,
          versionNumber: nextVersionNumber,
          fileName: params.fileName,
          filePath: params.filePath,
          mimeType: params.mimeType,
          fileSizeBytes: params.fileSizeBytes,
          uploadedById: params.uploadedById,
          note: params.note ?? null,
        },
        select: { id: true },
      });

      const updatedDoc = await tx.projectDocument.update({
        where: { id: docId },
        data: {
          currentVersionId: version.id,
          status: targetStatus,
          submittedAt: firstSubmittedAt,
        },
        include: projectDocumentInclude,
      });

      await writeAudit(tx, { ...params.audit, entityId: docId });

      return updatedDoc;
    });
  },

  async replaceDraftVersionFile(params: {
    documentId: string;
    versionId: string;
    fileName: string;
    filePath: string;
    mimeType: string;
    fileSizeBytes: number;
    uploadedById: string;
    note: string | undefined;
    audit: AuditWriteInput;
  }): Promise<ProjectDocumentRecord> {
    return prisma.$transaction(async (tx) => {
      await tx.documentVersion.update({
        where: { id: params.versionId },
        data: {
          fileName: params.fileName,
          filePath: params.filePath,
          mimeType: params.mimeType,
          fileSizeBytes: params.fileSizeBytes,
          uploadedById: params.uploadedById,
          note: params.note ?? null,
          uploadedAt: new Date(),
        },
      });

      const updatedDoc = await tx.projectDocument.update({
        where: { id: params.documentId },
        data: { updatedAt: new Date() },
        include: projectDocumentInclude,
      });

      await writeAudit(tx, params.audit);
      return updatedDoc;
    });
  },

  async submitDraftDocument(params: {
    documentId: string;
    audit: AuditWriteInput;
  }): Promise<ProjectDocumentRecord> {
    return prisma.$transaction(async (tx) => {
      const updatedDoc = await tx.projectDocument.update({
        where: { id: params.documentId },
        data: {
          status: "SUBMITTED",
          submittedAt: new Date(),
        },
        include: projectDocumentInclude,
      });

      await writeAudit(tx, params.audit);
      return updatedDoc;
    });
  },

  async deleteDraftDocument(params: {
    documentId: string;
    audit: AuditWriteInput;
  }): Promise<{ id: string }> {
    return prisma.$transaction(async (tx) => {
      await tx.projectDocument.delete({
        where: { id: params.documentId },
      });

      await writeAudit(tx, params.audit);
      return { id: params.documentId };
    });
  },

  async updateDocumentStatus(params: {
    documentId: string;
    status: DocumentStatus;
    audit: AuditWriteInput;
  }): Promise<ProjectDocumentRecord> {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "ProjectDocument" WHERE "id" = ${params.documentId}::uuid FOR UPDATE
      `;

      const doc = await tx.projectDocument.findUnique({
        where: { id: params.documentId },
        select: { id: true },
      });
      if (!doc) throw new NotFoundError("Document not found");

      const updated = await tx.projectDocument.update({
        where: { id: params.documentId },
        data: { status: params.status },
        include: projectDocumentInclude,
      });

      await writeAudit(tx, params.audit);
      return updated;
    });
  },

  async upsertRepositoryReference(params: {
    groupId: string;
    url: string;
    registeredById: string;
    audit: AuditWriteInput;
  }): Promise<RepositoryReferenceRecord> {
    return prisma.$transaction(async (tx) => {
      const ref = await tx.repositoryReference.upsert({
        where: { groupId: params.groupId },
        create: {
          groupId: params.groupId,
          url: params.url,
          isValidated: true,
          registeredById: params.registeredById,
        },
        update: {
          url: params.url,
          isValidated: true,
          registeredById: params.registeredById,
        },
        include: repositoryReferenceInclude,
      });

      await writeAudit(tx, { ...params.audit, entityId: ref.id });
      return ref;
    });
  },
};
