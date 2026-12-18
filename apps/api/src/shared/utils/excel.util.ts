import * as XLSX from "xlsx";
import { BadRequestError } from "../exceptions/index.js";

export interface RawStudentRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  studentId?: string;
  email?: string;
}

export interface CredentialExportRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  studentId: string | null;
  email: string | null;
  username: string | null;
  temporaryPassword: string | null;
  status: "CREATED" | "FAILED";
  error: string | null;
}

export type ReportExportCell = string | number | null;

export interface ReportExportSheet {
  name: string;
  columns: readonly string[];
  rows: readonly Readonly<Record<string, ReportExportCell>>[];
}

function toReportWorksheet(sheet: ReportExportSheet) {
  const rows = sheet.rows.map((row) =>
    sheet.columns.map((column) => {
      const value = row[column];
      if (typeof value !== "string") return value ?? "";
      return /^[\t\r\n ]*[=+\-@]/.test(value) ? `'${value}` : value;
    }),
  );
  return XLSX.utils.aoa_to_sheet([[...sheet.columns], ...rows]);
}

export function buildReportWorkbook(sheets: readonly ReportExportSheet[]): Buffer {
  const workbook = XLSX.utils.book_new();
  for (const sheet of sheets) {
    XLSX.utils.book_append_sheet(
      workbook,
      toReportWorksheet(sheet),
      sheet.name.slice(0, 31),
    );
  }
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export function buildReportCsv(sheet: ReportExportSheet): Buffer {
  const worksheet = toReportWorksheet(sheet);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  return Buffer.from(`\uFEFF${csv}`, "utf8");
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function readCell(record: Record<string, unknown>, keys: string[]): string {
  for (const [rawKey, value] of Object.entries(record)) {
    if (keys.includes(normalizeHeader(rawKey)) && value !== undefined && value !== null) {
      return String(value).trim();
    }
  }
  return "";
}

export function parseStudentExcel(buffer: Buffer): RawStudentRow[] {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new BadRequestError("Uploaded Excel file contains no sheets");
  }

  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet) {
    throw new BadRequestError("Uploaded Excel sheet is empty");
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  if (rows.length === 0) {
    throw new BadRequestError("Uploaded Excel file contains no student rows");
  }

  return rows.map((row, index) => {
    const firstName = readCell(row, ["firstname", "fname"]);
    const lastName = readCell(row, ["lastname", "lname", "surname"]);
    const studentId = readCell(row, ["studentid", "id", "regno"]);
    const email = readCell(row, ["email", "emailaddress"]);

    return {
      rowNumber: index + 2,
      firstName,
      lastName,
      ...(studentId ? { studentId } : {}),
      ...(email ? { email } : {}),
    };
  });
}

export function buildCredentialsWorkbook(results: CredentialExportRow[]): Buffer {
  const rows = results
    .filter((r) => r.status === "CREATED")
    .map((r) => ({
      "Full Name": `${r.firstName} ${r.lastName}`.trim(),
      Username: r.username ?? "",
      "Temporary Password": r.temporaryPassword ?? "",
    }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Student Credentials");

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export function buildStudentTemplateWorkbook(): Buffer {
  const sampleRows = [
    {
      firstName: "Abebe",
      lastName: "Bikila",
      studentId: "UGR/0001/14",
      email: "abebe.bikila@example.edu",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Students");

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
