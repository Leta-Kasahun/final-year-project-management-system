import { afterEach, describe, expect, test, vi } from "vitest";
import { UserRole } from "../../../../generated/prisma/client.js";
import { AuditAction, NotFoundError } from "../../../../shared/index.js";
import {
  SECURITY_AUDIT_ACTIONS,
  auditRepository,
  buildAuditWhere,
} from "../repository/audit.repository.js";
import {
  auditLogIdParamsSchema,
  listAuditLogsQuerySchema,
} from "../schemas/audit.schema.js";
import { auditService } from "../services/audit.service.js";

function makeAuditRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    actorId: "22222222-2222-4222-8222-222222222222",
    actor: {
      id: "22222222-2222-4222-8222-222222222222",
      firstName: "Leta",
      lastName: "Kasahun",
      username: "superadmin",
      role: UserRole.SUPER_ADMIN,
    },
    action: AuditAction.PROPOSAL_APPROVED,
    entityType: "Proposal",
    entityId: "33333333-3333-4333-8333-333333333333",
    metadata: { groupId: "grp-1", status: "APPROVED" },
    ipAddress: "127.0.0.1",
    userAgent: "Mozilla/5.0 Chrome/130.0.0.0",
    createdAt: new Date("2026-12-21T12:00:00.000Z"),
    ...overrides,
  };
}

describe("Audit schemas", () => {
  test("parses default pagination and validates UUIDs", () => {
    const query = listAuditLogsQuerySchema.parse({});
    expect(query.page).toBe(1);
    expect(query.limit).toBe(20);
    expect(query.category).toBe("ALL");
    expect(query.sortBy).toBe("createdAt");
    expect(query.sortOrder).toBe("desc");

    expect(() => auditLogIdParamsSchema.parse({ id: "bad-id" })).toThrow();
  });
});

describe("buildAuditWhere", () => {
  test("excludes TOKEN_REFRESHED by default and restricts auth security logs for DEPARTMENT_HEAD", () => {
    const query = listAuditLogsQuerySchema.parse({
      category: "ALL",
      search: "dawit",
      from: "2026-12-01",
      to: "2026-12-21",
    });

    const deptWhere = buildAuditWhere(query, UserRole.DEPARTMENT_HEAD);
    expect(deptWhere.AND).toEqual(
      expect.arrayContaining([
        { action: { notIn: [...SECURITY_AUDIT_ACTIONS] } },
        { action: { not: AuditAction.TOKEN_REFRESHED } },
      ]),
    );

    const adminWhere = buildAuditWhere(query, UserRole.SUPER_ADMIN);
    expect(adminWhere.AND).not.toEqual(
      expect.arrayContaining([
        { action: { notIn: [...SECURITY_AUDIT_ACTIONS] } },
      ]),
    );
  });

  test("allows explicit TOKEN_REFRESHED action filter when requested", () => {
    const query = listAuditLogsQuerySchema.parse({
      action: AuditAction.TOKEN_REFRESHED,
    });
    const adminWhere = buildAuditWhere(query, UserRole.SUPER_ADMIN);
    expect(adminWhere.AND).toContainEqual({
      action: AuditAction.TOKEN_REFRESHED,
    });
  });
});

describe("auditService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("listLogs returns mapped DTOs and pagination metadata", async () => {
    vi.spyOn(auditRepository, "findMany").mockResolvedValueOnce({
      items: [makeAuditRow() as never],
      total: 25,
    });

    const query = listAuditLogsQuerySchema.parse({ page: 1, limit: 20 });
    const result = await auditService.listLogs(query, UserRole.SUPER_ADMIN);

    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.createdAt).toBe("2026-12-21T12:00:00.000Z");
    expect(result.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 25,
      totalPages: 2,
    });
  });

  test("getLogById throws NotFoundError when entry is missing or restricted", async () => {
    vi.spyOn(auditRepository, "findById").mockResolvedValueOnce(null);
    await expect(
      auditService.getLogById("11111111-1111-4111-8111-111111111111", UserRole.DEPARTMENT_HEAD),
    ).rejects.toThrow(NotFoundError);
  });

  test("exportCsv formats audit rows safely via shared CSV builder", async () => {
    vi.spyOn(auditRepository, "findForExport").mockResolvedValueOnce([
      makeAuditRow({ actor: null, actorId: null }) as never,
    ]);

    const result = await auditService.exportCsv(
      { category: "ALL" },
      UserRole.SUPER_ADMIN,
    );
    expect(result.filename).toBe("audit-logs.csv");
    const csv = result.buffer.toString("utf8");
    expect(csv).toContain("Timestamp,Actor,Username,Role,Action,Module");
    expect(csv).toContain("System,system,SYSTEM,PROPOSAL_APPROVED,Proposal");
  });
});
