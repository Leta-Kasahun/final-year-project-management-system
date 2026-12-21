"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import {
  downloadBase64Workbook,
  useBulkImportStudents,
  useDownloadStudentTemplate,
} from "../hooks";

interface BulkImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BulkImportDialog({ open, onOpenChange }: BulkImportDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const importMutation = useBulkImportStudents();
  const templateMutation = useDownloadStudentTemplate();

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFile(null);
      setFileError(null);
      importMutation.reset();
    }
    onOpenChange(nextOpen);
  };

  const handleFileSelect = (selected: File | null) => {
    setFileError(null);
    setFile(selected);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleFileSelect(dropped);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setFileError("Please select an Excel (.xlsx or .xls) file");
      return;
    }
    importMutation.mutate(file);
  };

  const result = importMutation.data;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-none border-[#E2E8F0] bg-white sm:max-w-xl">
        <DialogHeader className="flex flex-row items-center justify-between border-b border-[#E2E8F0] pb-3 pr-6">
          <DialogTitle className="text-lg font-semibold text-[#0F172A]">
            Import Students
          </DialogTitle>

          <LoadingButton
            type="button"
            variant="outline"
            isLoading={templateMutation.isPending}
            loadingText="Downloading..."
            onClick={() => templateMutation.mutate()}
            className="h-8 border-[#E2E8F0] px-3 text-xs text-[#3A5578] hover:bg-[#EAF7FE]"
          >
            <Download className="size-3.5" />
            <span>Template</span>
          </LoadingButton>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2" noValidate>
          <ErrorAlert
            error={importMutation.error ?? fileError}
            title="Import failed"
            onDismiss={() => {
              setFileError(null);
              importMutation.reset();
            }}
          />

          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-6 text-center transition-colors",
              isDragging
                ? "border-[#48B5E8] bg-[#EAF7FE]"
                : "border-[#E2E8F0] bg-[#F2F2F2]/40 hover:border-[#48B5E8] hover:bg-[#F0F9FF]",
            )}
          >
            <div className="flex size-10 items-center justify-center border border-[#E2E8F0] bg-white text-[#48B5E8]">
              {file ? (
                <FileSpreadsheet className="size-5" />
              ) : (
                <Upload className="size-5" />
              )}
            </div>

            {file ? (
              <p className="text-sm font-medium text-[#0F172A]">{file.name}</p>
            ) : (
              <p className="text-sm font-medium text-[#0F172A]">
                Drop Excel file here or click to browse
              </p>
            )}
            <p className="text-xs text-[#64748B]">.xlsx or .xls</p>

            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
            />
          </div>

          <LoadingButton
            type="submit"
            isLoading={importMutation.isPending}
            loadingText="Uploading..."
            className="h-10 w-full bg-[#3A5578] text-white hover:bg-[#2D4565]"
          >
            <Upload className="size-4" />
            <span>Upload & Process</span>
          </LoadingButton>
        </form>

        {result ? (
          <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
            <div className="grid grid-cols-1 gap-2 text-center text-sm sm:grid-cols-3">
              <div className="border border-[#E2E8F0] bg-[#F2F2F2] p-2">
                <p className="text-xs text-[#64748B]">Total</p>
                <p className="font-semibold text-[#0F172A]">{result.totalRows}</p>
              </div>
              <div className="border border-[#3A5578] bg-[#EAF0F6] p-2">
                <p className="text-xs text-[#3A5578]">Succeeded</p>
                <p className="font-semibold text-[#3A5578]">
                  {result.createdCount}
                </p>
              </div>
              <div className="border border-[#DC2626] bg-[#FEF2F2] p-2">
                <p className="text-xs text-[#DC2626]">Failed</p>
                <p className="font-semibold text-[#DC2626]">
                  {result.failedCount}
                </p>
              </div>
            </div>

            {result.results.length > 0 ? (
              <div className="max-h-44 overflow-y-auto border border-[#E2E8F0] text-xs">
                {result.results.map((row) => (
                  <div
                    key={row.rowNumber}
                    className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-3 py-2 last:border-b-0"
                  >
                    <span className="truncate font-medium text-[#0F172A]">
                      Row {row.rowNumber}: {row.firstName} {row.lastName}
                    </span>
                    {row.status === "CREATED" ? (
                      <span className="shrink-0 font-mono text-[#059669]">
                        {row.username}
                      </span>
                    ) : (
                      <span className="truncate text-[#DC2626]">
                        {row.error ?? "Failed"}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            <LoadingButton
              type="button"
              onClick={() => {
                downloadBase64Workbook(
                  result.workbookBase64,
                  "student-credentials.xlsx",
                );
                handleOpenChange(false);
              }}
              className="h-10 w-full bg-[#48B5E8] text-white hover:bg-[#279FD8]"
            >
              <Download className="size-4" />
              <span>Download Credentials (.xlsx)</span>
            </LoadingButton>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
