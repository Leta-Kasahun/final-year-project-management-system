"use client";

import { useState, type FormEvent } from "react";
import { RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { USER_ROLES } from "@/constants/roles";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { useIngestResults } from "../hooks/use-result-mutations";
import type { IngestionOutcomeStatus, ResultIngestionSummary } from "../types/result.types";
import { describeResultError } from "../utils/result-errors";
import { canIngestResults, type ResultActorScope } from "../utils/result-permissions";
import { isValidFilterId } from "./ResultTableToolbar";

const OUTCOME_LABELS: Record<IngestionOutcomeStatus, string> = {
  CREATED: "Created",
  ALREADY_EXISTS: "Already exists",
  SKIPPED: "Skipped",
  FAILED: "Failed",
};

interface ResultIngestionViewProps {
  defenseRecordId: string;
  defenseIdError?: string | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  summary: ResultIngestionSummary | undefined;
  isDepartmentWide?: boolean;
  onDefenseRecordIdChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function ResultIngestionView({
  defenseRecordId,
  defenseIdError,
  isPending,
  isError,
  error,
  summary,
  isDepartmentWide = false,
  onDefenseRecordIdChange,
  onSubmit,
}: ResultIngestionViewProps) {
  const counts = summary
    ? [
        { label: "Scanned", value: summary.scanned },
        { label: "Eligible", value: summary.eligible },
        { label: "Created", value: summary.created },
        { label: "Already exists", value: summary.alreadyExists },
        { label: "Skipped", value: summary.skipped },
        { label: "Failed", value: summary.failed },
      ]
    : [];

  return (
    <section
      aria-label="M08 grade ingestion"
      className="space-y-4 border border-border-default bg-bg-surface p-4"
    >
      <div className="space-y-1">
        <h2 className="text-h4">Ingest Submitted M08 Grades</h2>
        <p className="text-sm text-text-body">
          {isDepartmentWide
            ? "Scan completed department defenses and create missing draft results without overwriting existing marks."
            : "Scan your assigned completed defenses and create missing draft results without overwriting existing marks."}
        </p>
      </div>

      <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <FormField
          label="Defense Record ID (optional)"
          htmlFor="ingest-defense-id"
          error={defenseIdError}
          hint={
            isDepartmentWide
              ? "Leave blank to scan all completed department defenses."
              : "Leave blank to scan all assigned completed defenses."
          }
        >
          <Input
            id="ingest-defense-id"
            value={defenseRecordId}
            disabled={isPending}
            onChange={(event) => onDefenseRecordIdChange(event.target.value)}
            placeholder="All assigned completed defenses"
            className="rounded-none"
          />
        </FormField>

        <LoadingButton
          type="submit"
          isLoading={isPending}
          loadingText="Ingesting grades..."
          disabled={Boolean(defenseIdError)}
          className="bg-brand-primary text-white hover:bg-brand-hover"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          <span>Ingest Submitted Grades</span>
        </LoadingButton>
      </form>

      {isPending && (
        <p role="status" className="text-sm text-text-body">
          Scanning assigned completed defenses and checking eligibility...
        </p>
      )}

      {isError && (
        <ErrorAlert
          title="Grade ingestion failed"
          error={describeResultError(error, "Unable to ingest submitted M08 grades.")}
        />
      )}

      {summary && (
        <div aria-live="polite" className="space-y-3 border-t border-border-default pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-text-primary">
              {summary.failed > 0 && summary.created > 0
                ? "Ingestion partially completed with some failures."
                : summary.failed > 0
                  ? "Ingestion completed with failed records."
                  : summary.created > 0 && summary.skipped > 0
                    ? "Ingestion partially completed: some records created and some skipped."
                    : summary.created > 0
                      ? "Draft results ingested successfully."
                      : summary.scanned === 0
                        ? "No grading records found for the requested scope."
                        : "Ingestion check finished with no new drafts created."}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {counts.map((item) => (
              <div key={item.label} className="border border-border-default bg-bg-main p-2.5">
                <dt className="text-xs text-text-body">{item.label}</dt>
                <dd className="text-base font-semibold tabular-nums text-text-primary">{item.value}</dd>
              </div>
            ))}
          </dl>

          {summary.items.length > 0 && (
            <div className="overflow-x-auto border border-border-default">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border-default bg-bg-main text-text-primary">
                  <tr>
                    <th className="px-3 py-2 font-medium">Grade ID</th>
                    <th className="px-3 py-2 font-medium">Defense ID</th>
                    <th className="px-3 py-2 font-medium">Outcome</th>
                    <th className="px-3 py-2 font-medium">Result ID</th>
                    <th className="px-3 py-2 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-default">
                  {summary.items.map((item) => (
                    <tr key={`${item.gradeId}:${item.status}`}>
                      <td className="px-3 py-2 font-mono text-xs">{item.gradeId}</td>
                      <td className="px-3 py-2 font-mono text-xs">{item.defenseRecordId}</td>
                      <td className="px-3 py-2 font-medium">{OUTCOME_LABELS[item.status]}</td>
                      <td className="px-3 py-2 font-mono text-xs">{item.resultId ?? "—"}</td>
                      <td className="px-3 py-2 text-text-body">{item.reason ?? "Created draft"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function ResultIngestionPanel({ actor }: { actor: ResultActorScope }) {
  const [defenseRecordId, setDefenseRecordId] = useState("");
  const mutation = useIngestResults(actor);

  if (!canIngestResults(actor.role)) {
    return null;
  }

  const trimmedId = defenseRecordId.trim();
  const defenseIdError = !isValidFilterId(trimmedId)
    ? "Defense Record ID may only use letters, numbers, underscores, and hyphens."
    : undefined;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (defenseIdError || mutation.isPending) return;
    mutation.mutate(trimmedId ? { defenseRecordId: trimmedId } : {});
  }

  return (
    <ResultIngestionView
      defenseRecordId={defenseRecordId}
      defenseIdError={defenseIdError}
      isPending={mutation.isPending}
      isError={mutation.isError}
      error={mutation.error}
      summary={mutation.data}
      isDepartmentWide={actor.role === USER_ROLES.DEPARTMENT_HEAD}
      onDefenseRecordIdChange={setDefenseRecordId}
      onSubmit={handleSubmit}
    />
  );
}
