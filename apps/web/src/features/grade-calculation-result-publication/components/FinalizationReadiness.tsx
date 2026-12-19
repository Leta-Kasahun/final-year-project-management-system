import { ErrorAlert, LoadingButton } from "@/shared/components";
import { GRADING_COMPONENTS, GRADING_LIMITS } from "../constants/grading.constants";
import type { FinalizationReadiness as Readiness } from "../types/result.types";
import { formatMark } from "../utils/result-display";
import { describeResultError } from "../utils/result-errors";

export function FinalizationReadiness({ readiness, error, pending, busy, validate }: {
  readiness: Readiness | undefined;
  error: unknown;
  pending: boolean;
  busy: boolean;
  validate: () => void;
}) {
  const statusContainerClass = readiness
    ? readiness.isReady
      ? "space-y-2 border border-success/50 bg-success/10 p-3 text-sm"
      : "space-y-2 border border-destructive/50 bg-destructive/10 p-3 text-sm"
    : "";

  return (
    <section aria-label="Finalization readiness" className="space-y-3 border border-border-default bg-bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-text-primary">Finalization readiness</h3>
          <p className="text-xs text-text-secondary">
            Verify all grading components and upstream approvals before locking marks.
          </p>
        </div>
        <LoadingButton
          variant="outline"
          isLoading={pending}
          disabled={busy}
          loadingText="Validating…"
          onClick={validate}
          className="rounded-none"
        >
          {readiness ? "Re-validate marks" : "Validate result"}
        </LoadingButton>
      </div>
      {error ? (
        <ErrorAlert title="Validation failed" error={describeResultError(error, "Unable to validate this result. Try again.")} />
      ) : readiness ? (
        <div role="status" className={statusContainerClass}>
          <p className={`font-semibold ${readiness.isReady ? "text-text-success" : "text-destructive"}`}>
            {readiness.isReady ? "Ready to finalize" : "Finalization blocked"}
          </p>
          {readiness.isReady && (
            <>
              <p className="text-text-body">All required grading components and approvals are complete.</p>
              <p className="font-medium text-text-primary">
                Validated total: {formatMark(readiness.calculatedTotal, GRADING_LIMITS.TOTAL_MAX)}
              </p>
            </>
          )}
          {readiness.blockingReasons.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-text-primary">
              {readiness.blockingReasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}
            </ul>
          )}
          {GRADING_COMPONENTS.map(({ key, label }) => {
            const invalid = readiness.invalidComponents[key];
            return invalid ? <p key={key} className="text-destructive">{label} — {invalid}</p> : null;
          })}
        </div>
      ) : (
        <p className="text-sm text-text-body">
          Run validation to verify recorded marks, advisor evaluation approval, and defense prerequisites.
        </p>
      )}
    </section>
  );
}
