import { Router } from "express";
import { UserRole } from "../../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  excelUpload,
  requireFirstLoginComplete,
  validate,
} from "../../../../middlewares/index.js";
import { provisioningController } from "../controllers/index.js";
import {
  bulkImportQuerySchema,
  provisionStudentBodySchema,
} from "../schemas/index.js";

export const provisioningRouter = Router();

provisioningRouter.use(
  authenticate,
  requireFirstLoginComplete,
  authorize(UserRole.DEPARTMENT_HEAD, UserRole.SUPER_ADMIN),
);

provisioningRouter.get("/students/template", provisioningController.downloadTemplate);

provisioningRouter.post(
  "/students",
  validate({ body: provisionStudentBodySchema }),
  provisioningController.provisionStudent,
);

provisioningRouter.post(
  "/students/bulk-import",
  validate({ query: bulkImportQuerySchema }),
  excelUpload.single("file"),
  provisioningController.bulkImportStudents,
);
