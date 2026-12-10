import {
  AuditAction,
  AuditEntityType,
  buildCredentialsWorkbook,
  buildStudentTemplateWorkbook,
  parseStudentExcel,
} from "../../../../shared/index.js";
import { provisioningRepository } from "../repository/index.js";
import { provisionStudentBodySchema } from "../schemas/index.js";
import type {
  BulkImportRowResult,
  BulkProvisionResult,
  ProvisionStudentInput,
  ProvisioningRequestContext,
} from "../types/index.js";
import { createSingleStudentRecord } from "./student-provisioning.helper.js";

export const provisioningService = {
  async provisionStudent(
    input: ProvisionStudentInput,
    ctx: ProvisioningRequestContext,
  ) {
    const { student, username, temporaryPassword } =
      await createSingleStudentRecord(input, ctx.actorId);

    await provisioningRepository.createAuditLog({
      actorId: ctx.actorId,
      action: AuditAction.STUDENT_PROVISIONED,
      entityType: AuditEntityType.USER,
      entityId: student.id,
      metadata: { username, studentId: student.studentId },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return {
      student,
      credentials: { username, temporaryPassword },
    };
  },

  async bulkProvisionFromExcel(
    fileBuffer: Buffer,
    ctx: ProvisioningRequestContext,
  ): Promise<{ summary: BulkProvisionResult; workbookBuffer: Buffer }> {
    const rawRows = parseStudentExcel(fileBuffer);
    const results: BulkImportRowResult[] = [];
    let createdCount = 0;

    for (const raw of rawRows) {
      const parsed = provisionStudentBodySchema.safeParse({
        firstName: raw.firstName,
        lastName: raw.lastName,
        ...(raw.studentId ? { studentId: raw.studentId } : {}),
        ...(raw.email ? { email: raw.email } : {}),
      });

      if (!parsed.success) {
        const message = parsed.error.issues.map((i) => i.message).join("; ");
        results.push({
          rowNumber: raw.rowNumber,
          firstName: raw.firstName,
          lastName: raw.lastName,
          studentId: raw.studentId ?? null,
          email: raw.email ?? null,
          username: null,
          temporaryPassword: null,
          status: "FAILED",
          error: message,
        });
        continue;
      }

      try {
        const { username, temporaryPassword } = await createSingleStudentRecord(
          parsed.data,
          ctx.actorId,
        );
        createdCount += 1;
        results.push({
          rowNumber: raw.rowNumber,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          studentId: parsed.data.studentId ?? null,
          email: parsed.data.email ?? null,
          username,
          temporaryPassword,
          status: "CREATED",
          error: null,
        });
      } catch (err) {
        results.push({
          rowNumber: raw.rowNumber,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          studentId: parsed.data.studentId ?? null,
          email: parsed.data.email ?? null,
          username: null,
          temporaryPassword: null,
          status: "FAILED",
          error: err instanceof Error ? err.message : "Failed to provision row",
        });
      }
    }

    const summary: BulkProvisionResult = {
      totalRows: rawRows.length,
      createdCount,
      failedCount: rawRows.length - createdCount,
      results,
    };

    await provisioningRepository.createAuditLog({
      actorId: ctx.actorId,
      action: AuditAction.STUDENTS_BULK_PROVISIONED,
      entityType: AuditEntityType.USER,
      metadata: {
        totalRows: summary.totalRows,
        createdCount: summary.createdCount,
        failedCount: summary.failedCount,
      },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return {
      summary,
      workbookBuffer: buildCredentialsWorkbook(results),
    };
  },

  getImportTemplate(): Buffer {
    return buildStudentTemplateWorkbook();
  },
};
