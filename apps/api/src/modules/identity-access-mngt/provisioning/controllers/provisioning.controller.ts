import type { Request, Response } from "express";
import {
  BadRequestError,
  UnauthorizedError,
  asyncHandler,
} from "../../../../shared/index.js";
import { bulkImportQuerySchema } from "../schemas/index.js";
import { provisioningService } from "../services/index.js";
import type {
  ProvisionStudentInput,
  ProvisioningRequestContext,
} from "../types/index.js";

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function extractContext(req: Request): ProvisioningRequestContext {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return {
    actorId: req.user.id,
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  };
}

export const provisioningController = {
  provisionStudent: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const result = await provisioningService.provisionStudent(
      req.body as ProvisionStudentInput,
      ctx,
    );
    res.status(201).json({
      success: true,
      message: "Student provisioned successfully",
      data: result,
    });
  }),

  bulkImportStudents: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw new BadRequestError("Excel file (.xlsx or .xls) is required");
    }

    const ctx = extractContext(req);
    const { format } = bulkImportQuerySchema.parse(req.query);
    const { summary, workbookBuffer } =
      await provisioningService.bulkProvisionFromExcel(req.file.buffer, ctx);

    if (format === "json") {
      res.status(201).json({
        success: true,
        message: `Processed ${summary.totalRows} rows (${summary.createdCount} created, ${summary.failedCount} failed)`,
        data: {
          ...summary,
          workbookBase64: workbookBuffer.toString("base64"),
        },
      });
      return;
    }

    res.setHeader("Content-Type", XLSX_MIME);
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="student-credentials.xlsx"',
    );
    res.status(201).send(workbookBuffer);
  }),

  downloadTemplate: asyncHandler(async (_req: Request, res: Response) => {
    const buffer = provisioningService.getImportTemplate();
    res.setHeader("Content-Type", XLSX_MIME);
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="student-import-template.xlsx"',
    );
    res.status(200).send(buffer);
  }),
};
