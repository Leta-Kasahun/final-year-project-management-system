"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import {
  ADVISOR_CRITERIA_OPTIONS,
  APPEAL_ACCEPTED_EXTENSIONS,
  APPEAL_COMPONENT_OPTIONS,
  APPEAL_MAX_FILE_SIZE_BYTES,
  APPEAL_MAX_FILES_TOTAL,
} from "../constants/appeal.constants";
import { useInvalidateAppeals } from "../hooks/useAppeals";
import { submitAppealFormSchema } from "../schemas/appeal.schema";
import { appealService } from "../services/appeal.service";
import type {
  AppealAdvisorCriterion,
  AppealComponentType,
  EligibleResultDto,
} from "../types/appeal.types";

export function StudentAppealSubmissionForm({
  result,
  onSuccess,
  onCancel,
  inDrawer = false,
}: {
  result: EligibleResultDto;
  onSuccess: (appealId: string) => void;
  onCancel: () => void;
  inDrawer?: boolean;
}) {
  const invalidate = useInvalidateAppeals();
  const [selected, setSelected] = useState<AppealComponentType[]>([]);
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [criteria, setCriteria] = useState<AppealAdvisorCriterion[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [confirmAccuracy, setConfirmAccuracy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleComponent = (type: AppealComponentType) => {
    setSelected((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  };

  const toggleCriterion = (code: AppealAdvisorCriterion) => {
    setCriteria((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files ?? []);
    const next = [...files, ...incoming];
    if (next.length > APPEAL_MAX_FILES_TOTAL) {
      setError(`Maximum ${APPEAL_MAX_FILES_TOTAL} supporting files allowed.`);
      return;
    }
    const oversized = incoming.find((f) => f.size > APPEAL_MAX_FILE_SIZE_BYTES);
    if (oversized) {
      setError(`"${oversized.name}" exceeds the 3 MB maximum size.`);
      return;
    }
    setError(null);
    setFiles(next);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      finalResultId: result.finalResultId,
      components: selected.map((type) => ({
        componentType: type,
        explanation: explanations[type] ?? "",
        ...(type === "ADVISOR_EVALUATION" ? { advisorCriteria: criteria } : {}),
      })),
      confirmAccuracy,
    };

    const parsed = submitAppealFormSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please review the form fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await appealService.submitAppeal(parsed.data);
      if (files.length > 0) {
        try {
          await appealService.uploadDocuments(created.id, files);
        } catch (uploadErr) {
          notify.error(
            getFriendlyErrorMessage(
              uploadErr,
              "Appeal submitted, but one or more files could not be uploaded.",
            ),
          );
        }
      }
      await invalidate();
      notify.success("Formal result appeal submitted successfully.");
      onSuccess(created.id);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, "Unable to submit appeal."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getOriginalMark = (type: AppealComponentType): number | null => {
    switch (type) {
      case "DOCUMENTATION":
        return result.documentationMark;
      case "IMPLEMENTATION":
        return result.implementationMark;
      case "PROPOSAL":
        return result.proposalMark;
      case "ADVISOR_EVALUATION":
        return result.individualMark;
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        inDrawer
          ? "space-y-5"
          : "space-y-5 border border-border-default bg-bg-surface p-5"
      }
    >
      {!inDrawer ? (
        <div className="border-b border-border-default pb-3">
          <h2 className="text-h4">Submit Formal Result Appeal</h2>
          <p className="mt-1 text-sm text-text-secondary">
            {result.projectTitle ?? result.groupName} &middot;{" "}
            {result.academicCycleName}
          </p>
        </div>
      ) : null}

      {error && <ErrorAlert title="Submission Error" error={error} />}

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-text-primary">
          Select result components to challenge
        </legend>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {APPEAL_COMPONENT_OPTIONS.map((opt) => {
            const isChecked = selected.includes(opt.type);
            const original = getOriginalMark(opt.type);
            return (
              <div
                key={opt.type}
                className={`border p-3 ${
                  isChecked
                    ? "border-brand-primary bg-bg-active"
                    : "border-border-default bg-bg-surface"
                }`}
              >
                <label className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium text-text-primary">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleComponent(opt.type)}
                      className="size-4 accent-brand-primary"
                    />
                    {opt.label}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-text-secondary">
                    {original ?? "—"} / {opt.maxMark}
                  </span>
                </label>

                {isChecked && (
                  <div className="mt-3 space-y-3">
                    {opt.type === "ADVISOR_EVALUATION" && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-medium text-text-primary">
                          Select CP1–CP6 criteria in dispute:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {ADVISOR_CRITERIA_OPTIONS.map((c) => {
                            const active = criteria.includes(c.code);
                            return (
                              <button
                                key={c.code}
                                type="button"
                                onClick={() => toggleCriterion(c.code)}
                                className={`border px-2.5 py-1 text-xs font-medium rounded-none ${
                                  active
                                    ? "border-brand-primary bg-brand-primary text-white"
                                    : "border-border-default bg-bg-surface text-text-body hover:bg-bg-hover"
                                }`}
                              >
                                {c.label} ({c.max})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-medium text-text-primary">
                        Explanation for {opt.label} (min 20 characters)
                      </label>
                      <textarea
                        rows={3}
                        value={explanations[opt.type] ?? ""}
                        onChange={(e) =>
                          setExplanations((prev) => ({
                            ...prev,
                            [opt.type]: e.target.value,
                          }))
                        }
                        placeholder={`Provide specific evidence-based reasons why your ${opt.label} mark should be reviewed...`}
                        className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary focus:border-brand-primary focus:outline-none rounded-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-2 border border-border-default bg-bg-main p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-text-primary">
              Supporting Evidence (optional)
            </p>
            <p className="text-xs text-text-secondary">
              Max {APPEAL_MAX_FILES_TOTAL} files total &middot; PDF, JPG, JPEG, PNG &middot; Max 3 MB each
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 border border-border-default bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-hover rounded-none">
            <Upload className="size-3.5" aria-hidden="true" />
            <span>Add Files</span>
            <input
              type="file"
              multiple
              accept={APPEAL_ACCEPTED_EXTENSIONS}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {files.length > 0 && (
          <ul className="divide-y divide-border-default border border-border-default bg-bg-surface">
            {files.map((file, idx) => (
              <li
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between px-3 py-2 text-xs"
              >
                <span className="truncate text-text-primary">
                  {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="cursor-pointer text-[#DC2626] hover:underline"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <label className="flex cursor-pointer items-start gap-2 border border-border-default bg-bg-active/60 p-3 text-sm text-text-primary">
        <input
          type="checkbox"
          checked={confirmAccuracy}
          onChange={(e) => setConfirmAccuracy(e.target.checked)}
          className="mt-0.5 size-4 accent-brand-primary"
        />
        <span>
          I confirm that all information and supporting documents submitted in this formal appeal are accurate and truthful. I understand that submitted appeals cannot be directly edited or deleted.
        </span>
      </label>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" className="rounded-none" onClick={onCancel}>
          Cancel
        </Button>
        <LoadingButton
          type="submit"
          isLoading={isSubmitting}
          loadingText="Submitting Appeal..."
          className="rounded-none bg-brand-primary text-white hover:bg-brand-hover"
        >
          Submit Formal Appeal
        </LoadingButton>
      </div>
    </form>
  );
}
