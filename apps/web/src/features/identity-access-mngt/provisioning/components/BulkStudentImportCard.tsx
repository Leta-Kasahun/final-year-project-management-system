"use client";

import { useRef, useState, type FormEvent } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import {
  useBulkImportStudents,
  useDownloadStudentTemplate,
} from "../hooks";

export function BulkStudentImportCard() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | undefined>();

  const importMutation = useBulkImportStudents();
  const templateMutation = useDownloadStudentTemplate();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setFileError("Please select an Excel (.xlsx or .xls) file");
      return;
    }

    setFileError(undefined);
    importMutation.mutate(selectedFile, {
      onSuccess: () => {
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      },
    });
  };

  return (
    <Card className="rounded-none border-[#E2E8F0] bg-white py-0 ring-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-[#E2E8F0] px-6 py-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="size-5 text-[#3A5578]" />
          <CardTitle className="text-lg font-semibold text-[#0F172A]">
            Bulk Excel Import
          </CardTitle>
        </div>

        <LoadingButton
          type="button"
          variant="outline"
          isLoading={templateMutation.isPending}
          loadingText="Downloading..."
          onClick={() => templateMutation.mutate()}
          className="h-9 border-[#E2E8F0] text-xs text-[#3A5578] hover:bg-[#EAF7FE]"
        >
          <Download className="size-3.5" />
          <span>Template</span>
        </LoadingButton>
      </CardHeader>

      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <ErrorAlert
            error={importMutation.error}
            title="Bulk import failed"
            onDismiss={() => importMutation.reset()}
          />

          <FormField
            label="Excel File (.xlsx, .xls)"
            htmlFor="bulk-excel-file"
            required
            hint="Columns: firstName, lastName, studentId (optional), email (optional)"
            error={fileError}
          >
            <input
              ref={fileInputRef}
              id="bulk-excel-file"
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => {
                setFileError(undefined);
                setSelectedFile(e.target.files?.[0] ?? null);
              }}
              className="block w-full border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#334155] file:mr-3 file:border-0 file:bg-[#EAF7FE] file:px-3 file:py-1 file:text-xs file:font-medium file:text-[#3A5578] hover:file:bg-[#48B5E8] hover:file:text-white cursor-pointer"
            />
          </FormField>

          <LoadingButton
            type="submit"
            isLoading={importMutation.isPending}
            loadingText="Importing & generating..."
            className="h-10 w-full bg-[#3A5578] text-white hover:bg-[#2D4565]"
          >
            <Upload className="size-4" />
            <span>Import & Download Credentials</span>
          </LoadingButton>
        </form>
      </CardContent>
    </Card>
  );
}
