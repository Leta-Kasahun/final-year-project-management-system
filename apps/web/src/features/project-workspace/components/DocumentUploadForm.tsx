"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { FileText, Upload } from "lucide-react";
import { cn } from "@/lib";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { notify } from "@/shared/utils";
import {
  useReplaceDraftDocument,
  useUploadDocument,
} from "../hooks";
import { uploadDocumentSchema, validateWorkspaceDocFile } from "../schemas";
import type { DocumentType } from "../types";

interface DocumentUploadFormProps {
  mode: "create" | "replace" | "version";
  groupId: string;
  type: DocumentType;
  onSuccess?: () => void;
}

export function DocumentUploadForm({
  mode,
  groupId,
  type,
  onSuccess,
}: DocumentUploadFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const uploadDocument = useUploadDocument();
  const replaceDraft = useReplaceDraftDocument();

  const isPending = uploadDocument.isPending || replaceDraft.isPending;
  const mutationError = uploadDocument.error ?? replaceDraft.error;

  const handleFileSelect = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setFileError(null);
      return;
    }
    const err = validateWorkspaceDocFile(file);
    if (err) {
      setFileError(err);
      setSelectedFile(null);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files?.[0] ?? null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErr = validateWorkspaceDocFile(selectedFile);
    if (validationErr || !selectedFile) {
      setFileError(validationErr ?? "Please select a PDF file.");
      return;
    }

    const noteParsed = uploadDocumentSchema.safeParse({
      note: note.trim() || undefined,
    });
    if (!noteParsed.success) {
      setFileError(noteParsed.error.issues[0]?.message ?? "Invalid note.");
      return;
    }

    try {
      if (mode === "replace") {
        await replaceDraft.mutateAsync({
          groupId,
          type,
          file: selectedFile,
          ...(noteParsed.data.note ? { note: noteParsed.data.note } : {}),
        });
        notify.success("Draft SRS PDF replaced.");
      } else {
        await uploadDocument.mutateAsync({
          groupId,
          type,
          file: selectedFile,
          submitMode: mode === "create" ? "DRAFT" : "SUBMITTED",
          ...(noteParsed.data.note ? { note: noteParsed.data.note } : {}),
        });
        notify.success(
          mode === "create"
            ? "SRS uploaded as draft."
            : "New SRS version uploaded.",
        );
      }
      setSelectedFile(null);
      setNote("");
      onSuccess?.();
    } catch {
      // Handled by hook onError toast
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 pt-2"
      noValidate
    >
      <ErrorAlert
        error={mutationError ?? fileError}
        title="Upload failed"
        onDismiss={() => {
          setFileError(null);
          uploadDocument.reset();
          replaceDraft.reset();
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
          {selectedFile ? (
            <FileText className="size-5" />
          ) : (
            <Upload className="size-5" />
          )}
        </div>

        {selectedFile ? (
          <p className="text-sm font-medium text-[#0F172A]">
            {selectedFile.name}
          </p>
        ) : (
          <p className="text-sm font-medium text-[#0F172A]">
            Drop SRS PDF file here or click to browse
          </p>
        )}
        <p className="text-xs text-[#64748B]">.pdf (max 20 MB)</p>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
        />
      </div>

      <FormField
        label="Version Note (optional)"
        htmlFor="workspace-doc-note"
        hint="Briefly describe what is included in this version."
      >
        <textarea
          id="workspace-doc-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Initial SRS draft with functional requirements"
          rows={2}
          maxLength={500}
          className="w-full rounded-none border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#48B5E8] focus:outline-none"
        />
      </FormField>

      <LoadingButton
        type="submit"
        isLoading={isPending}
        disabled={!selectedFile}
        loadingText="Uploading..."
        className="h-10 w-full rounded-none bg-[#48B5E8] text-white hover:bg-[#279FD8] cursor-pointer"
      >
        <Upload className="size-4" />
        <span>
          {mode === "replace"
            ? "Replace Draft PDF"
            : mode === "version"
              ? "Upload New Version"
              : "Upload SRS"}
        </span>
      </LoadingButton>
    </form>
  );
}
