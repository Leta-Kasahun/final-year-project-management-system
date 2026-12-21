import type { Prisma, UserRole } from "../../../../generated/prisma/client.js";

export interface AuditActorSummary {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
  readonly role: UserRole;
}

export interface AuditLogDto {
  readonly id: string;
  readonly actorId: string | null;
  readonly actor: AuditActorSummary | null;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string | null;
  readonly metadata: Prisma.JsonValue | null;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
  readonly createdAt: string;
}
