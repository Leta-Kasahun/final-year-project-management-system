import type { Prisma } from "../../../generated/prisma/client.js";

export interface SupervisionAuditInput {
  readonly actorId: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly metadata?: Prisma.InputJsonValue;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

export async function writeSupervisionAudit(
  tx: Prisma.TransactionClient,
  audit: SupervisionAuditInput,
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
