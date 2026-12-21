import { UserRole, type Prisma } from "../../../../generated/prisma/client.js";
import { prisma } from "../../../../lib/prisma.js";
import { AuditAction } from "../../../../shared/index.js";
import type { AuditLogFilterQuery, ListAuditLogsQuery } from "../schemas/audit.schema.js";

export const SECURITY_AUDIT_ACTIONS: readonly string[] = [
  AuditAction.LOGIN_SUCCESS,
  AuditAction.LOGIN_FAILED,
  AuditAction.LOGOUT,
  AuditAction.TOKEN_REFRESHED,
  AuditAction.FIRST_LOGIN_COMPLETED,
  AuditAction.PASSWORD_CHANGED,
  AuditAction.USER_CREATED,
  AuditAction.USER_UPDATED,
  AuditAction.ROLE_UPDATED,
  AuditAction.USER_ACTIVATED,
  AuditAction.USER_DEACTIVATED,
  AuditAction.PASSWORD_RESET_BY_ADMIN,
];

const ACTOR_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  role: true,
} as const;

function parseRangeBound(value: string, bound: "start" | "end"): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(
      `${value}T${bound === "start" ? "00:00:00.000Z" : "23:59:59.999Z"}`,
    );
  }
  return new Date(value);
}

export function buildAuditWhere(
  filters: AuditLogFilterQuery,
  viewerRole: UserRole,
): Prisma.AuditLogWhereInput {
  const clauses: Prisma.AuditLogWhereInput[] = [];

  if (viewerRole !== UserRole.SUPER_ADMIN) {
    clauses.push({ action: { notIn: [...SECURITY_AUDIT_ACTIONS] } });
  }

  if (filters.action) {
    clauses.push({ action: filters.action });
  } else {
    clauses.push({ action: { not: AuditAction.TOKEN_REFRESHED } });
  }

  if (filters.category === "SECURITY") {
    clauses.push({ action: { in: [...SECURITY_AUDIT_ACTIONS] } });
  } else if (filters.category === "WORKFLOW") {
    clauses.push({ action: { notIn: [...SECURITY_AUDIT_ACTIONS] } });
  }

  if (filters.entityType) {
    clauses.push({ entityType: filters.entityType });
  }
  if (filters.actorId) {
    clauses.push({ actorId: filters.actorId });
  }

  if (filters.from || filters.to) {
    clauses.push({
      createdAt: {
        ...(filters.from ? { gte: parseRangeBound(filters.from, "start") } : {}),
        ...(filters.to ? { lte: parseRangeBound(filters.to, "end") } : {}),
      },
    });
  }

  if (filters.search) {
    const term = filters.search;
    clauses.push({
      OR: [
        { action: { contains: term, mode: "insensitive" } },
        { entityType: { contains: term, mode: "insensitive" } },
        { entityId: { contains: term, mode: "insensitive" } },
        { ipAddress: { contains: term, mode: "insensitive" } },
        {
          actor: {
            OR: [
              { firstName: { contains: term, mode: "insensitive" } },
              { lastName: { contains: term, mode: "insensitive" } },
              { username: { contains: term, mode: "insensitive" } },
            ],
          },
        },
      ],
    });
  }

  return clauses.length > 0 ? { AND: clauses } : {};
}

export const auditRepository = {
  async findMany(query: ListAuditLogsQuery, viewerRole: UserRole) {
    const where = buildAuditWhere(query, viewerRole);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: [{ [query.sortBy]: query.sortOrder }, { id: "desc" }],
        skip,
        take: query.limit,
        include: { actor: { select: ACTOR_SELECT } },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string, viewerRole: UserRole) {
    const scopeWhere =
      viewerRole === UserRole.SUPER_ADMIN
        ? { id }
        : { id, action: { notIn: [...SECURITY_AUDIT_ACTIONS] } };

    return prisma.auditLog.findFirst({
      where: scopeWhere,
      include: { actor: { select: ACTOR_SELECT } },
    });
  },

  async findForExport(
    filters: AuditLogFilterQuery,
    viewerRole: UserRole,
    maxRows: number,
  ) {
    const where = buildAuditWhere(filters, viewerRole);
    return prisma.auditLog.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: maxRows,
      include: { actor: { select: ACTOR_SELECT } },
    });
  },
};
