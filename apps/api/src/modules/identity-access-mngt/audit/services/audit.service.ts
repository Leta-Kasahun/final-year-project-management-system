import type { UserRole } from "../../../../generated/prisma/client.js";
import { NotFoundError, buildReportCsv } from "../../../../shared/index.js";
import { auditRepository } from "../repository/audit.repository.js";
import type {
  AuditLogFilterQuery,
  ListAuditLogsQuery,
} from "../schemas/audit.schema.js";
import type { AuditLogDto } from "../types/audit.types.js";

const MAX_EXPORT_ROWS = 2000;

function toAuditLogDto(
  row: Awaited<ReturnType<typeof auditRepository.findMany>>["items"][number],
): AuditLogDto {
  return {
    id: row.id,
    actorId: row.actorId,
    actor: row.actor,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    metadata: row.metadata,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    createdAt: row.createdAt.toISOString(),
  };
}

export const auditService = {
  async listLogs(query: ListAuditLogsQuery, viewerRole: UserRole) {
    const { items, total } = await auditRepository.findMany(query, viewerRole);
    return {
      data: items.map(toAuditLogDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getLogById(id: string, viewerRole: UserRole): Promise<AuditLogDto> {
    const row = await auditRepository.findById(id, viewerRole);
    if (!row) {
      throw new NotFoundError("Audit log entry not found");
    }
    return toAuditLogDto(row);
  },

  async exportCsv(filters: AuditLogFilterQuery, viewerRole: UserRole) {
    const rows = await auditRepository.findForExport(
      filters,
      viewerRole,
      MAX_EXPORT_ROWS,
    );

    const sheet = {
      name: "AuditLogs",
      columns: [
        "Timestamp",
        "Actor",
        "Username",
        "Role",
        "Action",
        "Module",
        "Target ID",
        "IP Address",
        "User Agent",
        "Metadata",
      ],
      rows: rows.map((row) => ({
        Timestamp: row.createdAt.toISOString(),
        Actor: row.actor
          ? `${row.actor.firstName} ${row.actor.lastName}`
          : "System",
        Username: row.actor?.username ?? "system",
        Role: row.actor?.role ?? "SYSTEM",
        Action: row.action,
        Module: row.entityType,
        "Target ID": row.entityId ?? "",
        "IP Address": row.ipAddress ?? "",
        "User Agent": row.userAgent ?? "",
        Metadata: row.metadata ? JSON.stringify(row.metadata) : "",
      })),
    };

    return {
      filename: "audit-logs.csv",
      buffer: buildReportCsv(sheet),
    };
  },
};
