"use client";

import { useState } from "react";
import { validateWorkspaceDocFile } from "../schemas";
import type { DocumentType } from "../types";
import { useUploadDocument } from "./use-workspace";

export function useWorkspaceUploadController() {
  const uploadMutation = useUploadDocument();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);

  function handleFileChange(file: File | null) {
    setSelectedFile(file);
    setFileError(file ? (validateWorkspaceDocFile(file) ?? null) : null);
  }

  async function handleUpload(groupId: string, type: DocumentType) {
    if (!selectedFile) {
      setFileError("Please select a PDF file to upload");
      return;
    }
    const error = validateWorkspaceDocFile(selectedFile);
    if (error) {
      setFileError(error);
      return;
    }
    await uploadMutation.mutateAsync({ groupId, type, file: selectedFile, note: note.trim() || undefined });
    setSelectedFile(null);
    setNote("");
    setFileError(null);
  }

  return {
    selectedFile, note, fileError, isPending: uploadMutation.isPending,
    handleFileChange, handleNoteChange: setNote, handleUpload,
  };
}
