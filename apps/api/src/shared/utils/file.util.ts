
import { promises as fs, mkdirSync } from "node:fs";
import path from "node:path";
import { BadRequestError } from "../exceptions/index.js";

const PDF_MAGIC_BYTES = Buffer.from("%PDF-", "ascii");

const UPLOAD_ROOT_DIR = path.resolve(process.cwd(), "uploads");
const TITLE_UPLOADS_DIR = path.resolve(UPLOAD_ROOT_DIR, "titles");
const PROPOSAL_UPLOADS_DIR = path.resolve(UPLOAD_ROOT_DIR, "proposals");
const WORKSPACE_UPLOADS_DIR = path.resolve(UPLOAD_ROOT_DIR, "workspace");
const APPEAL_UPLOADS_DIR = path.resolve(UPLOAD_ROOT_DIR, "appeals");

export function ensureTitleUploadsDir(): string {
  mkdirSync(TITLE_UPLOADS_DIR, { recursive: true });
  return TITLE_UPLOADS_DIR;
}

export function ensureProposalUploadsDir(): string {
  mkdirSync(PROPOSAL_UPLOADS_DIR, { recursive: true });
  return PROPOSAL_UPLOADS_DIR;
}

export function ensureWorkspaceUploadsDir(): string {
  mkdirSync(WORKSPACE_UPLOADS_DIR, { recursive: true });
  return WORKSPACE_UPLOADS_DIR;
}

export function ensureAppealUploadsDir(): string {
  mkdirSync(APPEAL_UPLOADS_DIR, { recursive: true });
  return APPEAL_UPLOADS_DIR;
}

export function toRelativeUploadPath(absoluteFilePath: string): string {
  const relative = path.relative(UPLOAD_ROOT_DIR, path.resolve(absoluteFilePath));

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new BadRequestError("Invalid upload file path");
  }

  return relative.split(path.sep).join("/");
}

export function resolveSafeUploadPath(storedRelativePath: string): string {
  const normalized = storedRelativePath.split("/").join(path.sep);
  const resolved = path.resolve(UPLOAD_ROOT_DIR, normalized);

  const rootWithSep = UPLOAD_ROOT_DIR.endsWith(path.sep)
    ? UPLOAD_ROOT_DIR
    : `${UPLOAD_ROOT_DIR}${path.sep}`;

  if (!resolved.startsWith(rootWithSep)) {
    throw new BadRequestError("Invalid stored file path");
  }

  return resolved;
}

export async function hasPdfSignature(filePath: string): Promise<boolean> {
  let handle: fs.FileHandle | undefined;

  try {
    handle = await fs.open(filePath, "r");
    const buffer = Buffer.alloc(PDF_MAGIC_BYTES.length);

    const { bytesRead } = await handle.read(
      buffer,
      0,
      PDF_MAGIC_BYTES.length,
      0,
    );

    return (
      bytesRead === PDF_MAGIC_BYTES.length &&
      buffer.subarray(0, PDF_MAGIC_BYTES.length).equals(PDF_MAGIC_BYTES)
    );
  } catch {
    return false;
  } finally {
    await handle?.close();
  }
}

export async function safeDeleteAbsoluteFile(
  absolutePath: string | null | undefined,
): Promise<void> {
  if (!absolutePath) return;

  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Failed to remove uploaded file:", absolutePath, error);
    }
  }
}

export async function safeDeleteStoredFile(
  storedRelativePath: string | null | undefined,
): Promise<void> {
  if (!storedRelativePath) return;

  try {
    const resolved = resolveSafeUploadPath(storedRelativePath);
    await safeDeleteAbsoluteFile(resolved);
  } catch (error) {
    console.error("Invalid stored file path for cleanup:", storedRelativePath, error);
  }
}

export function sanitizeDownloadFilename(originalName: string): string {
  const base = path.basename(originalName)
    .replace(/[^\w.\-() ]+/g, "_")
    .trim();

  if (!base) return "document.pdf";

  return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
}
