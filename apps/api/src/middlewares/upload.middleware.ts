
import { randomUUID } from "node:crypto";
import path from "node:path";
import multer from "multer";
import { BadRequestError } from "../shared/exceptions/index.js";
import {
  ensureAppealUploadsDir,
  ensureProposalUploadsDir,
  ensureTitleUploadsDir,
  ensureWorkspaceUploadsDir,
} from "../shared/utils/index.js";

const ALLOWED_EXCEL_EXTENSIONS = new Set([".xlsx", ".xls"]);
const MAX_EXCEL_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const ALLOWED_PDF_EXTENSIONS = new Set([".pdf"]);
const ALLOWED_PDF_MIME_TYPES = new Set([
  "application/pdf",
  "application/x-pdf",
]);

const MAX_TITLE_PDF_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_PROPOSAL_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_APPEAL_PDF_SIZE_BYTES = 10 * 1024 * 1024;

export const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_EXCEL_FILE_SIZE_BYTES },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();

    if (!ALLOWED_EXCEL_EXTENSIONS.has(ext)) {
      callback(new BadRequestError("Only .xlsx and .xls files are supported"));
      return;
    }

    callback(null, true);
  },
});

const titlePdfStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, ensureTitleUploadsDir());
  },
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

export const titlePdfUpload = multer({
  storage: titlePdfStorage,
  limits: {
    fileSize: MAX_TITLE_PDF_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    if (
      !ALLOWED_PDF_EXTENSIONS.has(ext) ||
      !ALLOWED_PDF_MIME_TYPES.has(mime)
    ) {
      callback(new BadRequestError("Only .pdf files up to 10 MB are allowed"));
      return;
    }

    callback(null, true);
  },
});

const appealPdfStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, ensureAppealUploadsDir());
  },
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

const ALLOWED_APPEAL_EXTENSIONS = new Set([".pdf", ".jpg", ".jpeg", ".png"]);
const ALLOWED_APPEAL_MIME_TYPES = new Set([
  "application/pdf",
  "application/x-pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
]);
const MAX_APPEAL_EVIDENCE_SIZE_BYTES = 3 * 1024 * 1024;
const MAX_APPEAL_EVIDENCE_FILES = 5;

const appealEvidenceStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, ensureAppealUploadsDir());
  },
  filename: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_APPEAL_EXTENSIONS.has(ext) ? ext : ".bin";
    callback(null, `${randomUUID()}${safeExt}`);
  },
});

export const appealEvidenceUpload = multer({
  storage: appealEvidenceStorage,
  limits: {
    fileSize: MAX_APPEAL_EVIDENCE_SIZE_BYTES,
    files: MAX_APPEAL_EVIDENCE_FILES,
  },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    if (
      !ALLOWED_APPEAL_EXTENSIONS.has(ext) ||
      !ALLOWED_APPEAL_MIME_TYPES.has(mime)
    ) {
      callback(
        new BadRequestError(
          "Only PDF, JPG, JPEG, and PNG files up to 3 MB each are allowed",
        ),
      );
      return;
    }

    callback(null, true);
  },
});

export const appealPdfUpload = multer({
  storage: appealPdfStorage,
  limits: {
    fileSize: MAX_APPEAL_PDF_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    if (
      !ALLOWED_PDF_EXTENSIONS.has(ext) ||
      !ALLOWED_PDF_MIME_TYPES.has(mime)
    ) {
      callback(new BadRequestError("Only .pdf files up to 10 MB are allowed"));
      return;
    }

    callback(null, true);
  },
});

const proposalPdfStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, ensureProposalUploadsDir());
  },
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

export const proposalUpload = multer({
  storage: proposalPdfStorage,
  limits: { fileSize: MAX_PROPOSAL_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    if (
      !ALLOWED_PDF_EXTENSIONS.has(ext) ||
      !ALLOWED_PDF_MIME_TYPES.has(mime)
    ) {
      callback(new BadRequestError("Only .pdf files up to 10 MB are allowed"));
      return;
    }

    callback(null, true);
  },
});

const MAX_WORKSPACE_DOC_SIZE_BYTES = 20 * 1024 * 1024;

const workspaceDocStorage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, ensureWorkspaceUploadsDir());
  },
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

export const workspaceDocUpload = multer({
  storage: workspaceDocStorage,
  limits: { fileSize: MAX_WORKSPACE_DOC_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    if (
      !ALLOWED_PDF_EXTENSIONS.has(ext) ||
      !ALLOWED_PDF_MIME_TYPES.has(mime)
    ) {
      callback(new BadRequestError("Only .pdf files up to 20 MB are allowed"));
      return;
    }

    callback(null, true);
  },
});
