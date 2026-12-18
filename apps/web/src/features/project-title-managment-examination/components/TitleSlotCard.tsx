"use client";

import { useRef } from "react";
import { Upload } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormField, LoadingButton } from "@/shared/components";
import type { DraftSlotFormState } from "../utils";
import { TitlePdfActions } from "./TitlePdfActions";

interface TitleSlotCardProps {
  slot: DraftSlotFormState;
  readOnly: boolean;
  isUploading: boolean;
  errors?: { title?: string; description?: string; file?: string } | undefined;
  onChangeField: (field: "title" | "description", value: string) => void;
  onSelectFile: (file: File | null) => void;
}

export function TitleSlotCard({
  slot,
  readOnly,
  isUploading,
  errors,
  onChangeField,
  onSelectFile,
}: TitleSlotCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <Card className="rounded-none border-border-default bg-bg-surface shadow-none">
      <CardHeader className="border-b border-border-default pb-3">
        <CardTitle className="text-sm font-semibold text-text-primary">
          Title Option {slot.slotIndex}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <FormField
          label="Project Title"
          htmlFor={`title-slot-${slot.slotIndex}`}
          required
          error={errors?.title}
        >
          <Input
            id={`title-slot-${slot.slotIndex}`}
            value={slot.title}
            disabled={readOnly}
            maxLength={200}
            placeholder={`Enter distinct project title #${slot.slotIndex}`}
            onChange={(e) => onChangeField("title", e.target.value)}
            className="h-10 rounded-none border-border-default"
          />
        </FormField>

        <FormField
          label="Description / Scope"
          htmlFor={`desc-slot-${slot.slotIndex}`}
          required
          error={errors?.description}
        >
          <textarea
            id={`desc-slot-${slot.slotIndex}`}
            value={slot.description}
            disabled={readOnly}
            maxLength={2000}
            rows={4}
            placeholder="Summarize problem statement, scope, and objectives"
            onChange={(e) => onChangeField("description", e.target.value)}
            className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary disabled:bg-bg-main"
          />
        </FormField>

        <FormField
          label="Concept Paper (PDF, max 10 MB)"
          htmlFor={`pdf-slot-${slot.slotIndex}`}
          required
          error={errors?.file}
        >
          <div className="space-y-2">
            <TitlePdfActions
              titleId={slot.id}
              fileName={slot.fileName}
              fileSizeBytes={slot.fileSizeBytes}
              hasFile={slot.hasFile}
            />

            {!readOnly ? (
              <div>
                <input
                  ref={fileInputRef}
                  id={`pdf-slot-${slot.slotIndex}`}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const selected = e.target.files?.[0] ?? null;
                    onSelectFile(selected);
                    e.target.value = "";
                  }}
                />
                <LoadingButton
                  type="button"
                  variant="outline"
                  isLoading={isUploading}
                  loadingText="Uploading PDF..."
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 w-full border-border-default text-text-primary hover:bg-bg-active"
                >
                  <Upload className="size-4 text-accent" />
                  <span>{slot.hasFile ? "Replace PDF" : "Upload PDF"}</span>
                </LoadingButton>
              </div>
            ) : null}
          </div>
        </FormField>
      </CardContent>
    </Card>
  );
}
