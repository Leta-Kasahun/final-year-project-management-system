import path from "node:path";
import multer from "multer";
import { BadRequestError } from "../shared/exceptions/index.js";

const ALLOWED_EXTENSIONS = new Set([".xlsx", ".xls"]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      callback(new BadRequestError("Only .xlsx and .xls files are supported"));
      return;
    }
    callback(null, true);
  },
});
