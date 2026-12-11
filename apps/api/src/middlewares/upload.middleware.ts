import path from "node:path";
import multer from "multer";
import { BadRequestError } from "../shared/exceptions/index.js";

const EXCEL_EXTENSIONS = new Set([".xlsx", ".xls"]);
const PROPOSAL_EXTENSIONS = new Set([".pdf"]);
const MAX_EXCEL_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_PROPOSAL_SIZE_BYTES = 10 * 1024 * 1024;

export const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_EXCEL_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!EXCEL_EXTENSIONS.has(ext)) {
      callback(new BadRequestError("Only .xlsx and .xls files are supported"));
      return;
    }
    callback(null, true);
  },
});

export const proposalUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PROPOSAL_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!PROPOSAL_EXTENSIONS.has(ext)) {
      callback(new BadRequestError("Only PDF files are supported for proposals"));
      return;
    }
    callback(null, true);
  },
});
