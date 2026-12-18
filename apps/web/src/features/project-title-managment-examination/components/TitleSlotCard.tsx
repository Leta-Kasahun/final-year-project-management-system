"use client";

import { useRef } from "react";
import { ChevronDown, ChevronUp, Save, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib";
import { FormField, LoadingButton } from "@/shared/components";
import type { DraftSlotFormState } from "../utils";
import { TitlePdfActions } from "./TitlePdfActions";

interface TitleSlotCardProps {
  slot: DraftSlotFormState;
  isOpen: boolean;
  onToggle: () => void;
  readOnly: boolean;
  isUploading: boolean;
  isSaving: boolean;
  errors?: { title?: string; description?: string; file?: string } | undefined;
  onChangeField: (field: "title" | "description", value: string) => void;
  onSelectFile: (file: File | null) => void;
  onSaveSlotDraft: () => void;
}

export function getSlotReadiness(slot: DraftSlotFormState) {
  const hasTitle = slot.title.trim().length >= 3;
  const hasDescription = slot.description.trim().length > 0;
  if (hasTitle && hasDescription && slot.hasFile) {
    return {
      label: "Ready",
      className: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
    };
  }
  if (hasTitle && hasDescription && !slot.hasFile) {
    return {
      label: "Needs PDF",
      className: "border-border-default bg-bg-main text-[#3A5578]",
    };
  }
  return {
    label: "Incomplete",
    className: "border-border-default bg-bg-surface text-text-secondary",
  };
}

export function TitleSlotCard({
  slot,
  isOpen,
  onToggle,
  readOnly,
  isUploading,
  isSaving,
  errors,
  onChangeField,
  onSelectFile,
  onSaveSlotDraft,
}: TitleSlotCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const readiness = getSlotReadiness(slot);
  const hasError = Boolean(errors?.title || errors?.description || errors?.file);
  const titlePreview = slot.title.trim();

  return (
    <section
      className={cn(
        "border bg-bg-surface",
        hasError ? "border-[#DC2626]" : "border-border-default",
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-3 bg-secondary px-4 py-3 text-left transition-colors hover:bg-bg-hover"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-6 shrink-0 items-center justify-center border border-border-default bg-bg-surface text-xs font-semibold text-text-primary">
            {slot.slotIndex}
          </span>
          <div className="min-w-0">
            <span className="text-sm font-semibold text-text-primary">
              Title Option {slot.slotIndex}
            </span>
            {titlePreview ? (
              <span className="ml-2 text-sm text-text-secondary">
                — {titlePreview}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Badge
            variant="outline"
            className={cn("rounded-none font-medium", readiness.className)}
          >
            {readiness.label}
          </Badge>
          {isOpen ? (
            <ChevronUp className="size-4 text-text-secondary" />
          ) : (
            <ChevronDown className="size-4 text-text-secondary" />
          )}
        </div>
      </button>

      {isOpen ? (
        <div className="space-y-4 border-t border-border-default p-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <FormField
              label="Project Title"
              htmlFor={`title-slot-${slot.slotIndex}`}
              required
              error={errors?.title}
              hint={`${slot.title.length} / 200 characters`}
            >
              <Input
                id={`title-slot-${slot.slotIndex}`}
                value={slot.title}
                disabled={readOnly}
                maxLength={200}
                placeholder={`Enter distinct project title #${slot.slotIndex}`}
                onChange={(e) => onChangeField("title", e.target.value)}
                className="h-10 rounded-none border-border-default bg-bg-surface"
              />
            </FormField>

            <FormField
              label="Concept Paper (PDF, max 10 MB)"
              htmlFor={`pdf-slot-${slot.slotIndex}`}
              required
              error={errors?.file}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <TitlePdfActions
                    titleId={slot.id}
                    fileName={slot.fileName}
                    fileSizeBytes={slot.fileSizeBytes}
                    hasFile={slot.hasFile}
                  />
                </div>

                {!readOnly ? (
                  <div className="shrink-0">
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
                      loadingText="Uploading..."
                      onClick={() => fileInputRef.current?.click()}
                      className="h-10 w-full border-border-default px-4 text-text-primary hover:bg-bg-hover sm:w-auto"
                    >
                      <Upload className="size-4 text-[#279FD8]" />
                      <span>{slot.hasFile ? "Replace PDF" : "Upload PDF"}</span>
                    </LoadingButton>
                  </div>
                ) : null}
              </div>
            </FormField>
          </div>

          <FormField
            label="Description / Scope"
            htmlFor={`desc-slot-${slot.slotIndex}`}
            required
            error={errors?.description}
            hint={`${slot.description.length} / 2000 characters`}
          >
            <textarea
              id={`desc-slot-${slot.slotIndex}`}
              value={slot.description}
              disabled={readOnly}
              maxLength={2000}
              rows={3}
              placeholder="Summarize the problem statement, objectives, and proposed scope"
              onChange={(e) => onChangeField("description", e.target.value)}
              className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary disabled:bg-bg-main"
            />
          </FormField>

          {!readOnly ? (
            <div className="flex justify-end border-t border-border-default pt-3">
              <LoadingButton
                type="button"
                variant="outline"
                size="sm"
                isLoading={isSaving}
                loadingText="Saving..."
                onClick={onSaveSlotDraft}
                className="h-9 border-border-default px-3.5 text-text-primary hover:bg-bg-hover"
              >
                <Save className="size-3.5" />
                <span>Save Option {slot.slotIndex} Draft</span>
              </LoadingButton>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
