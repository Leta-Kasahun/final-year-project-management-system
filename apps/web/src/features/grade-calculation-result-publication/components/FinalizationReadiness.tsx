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
  return (
    <section aria-label="Finalization readiness" className="space-y-3 border border-border-default bg-bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">Finalization readiness</h3>
        <LoadingButton
          variant="outline"
          isLoading={pending}
          disabled={busy}
          loadingText="Validating…"
          onClick={validate}
        >
          {readiness ? "Validate again" : "Validate result"}
        </LoadingButton>
      </div>
      {error ? (
        <ErrorAlert title="Validation failed" error={describeResultError(error, "Unable to validate this result. Try again.")} />
      ) : readiness ? (
        <div role="status" className="space-y-2">
          <p className="font-medium">{readiness.isReady ? "Ready to finalize" : "Finalization blocked"}</p>
          {readiness.isReady && (
            <>
              <p>All required grading components are complete.</p>
              <p>Validated total {formatMark(readiness.calculatedTotal, GRADING_LIMITS.TOTAL_MAX)}</p>
            </>
          )}
          {readiness.blockingReasons.length > 0 && (
            <ul className="list-disc space-y-1 pl-5">
              {readiness.blockingReasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}
            </ul>
          )}
          {GRADING_COMPONENTS.map(({ key, label }) => {
            const invalid = readiness.invalidComponents[key];
            return invalid ? <p key={key} className="text-text-error">{label} — {invalid}</p> : null;
          })}
        </div>
      ) : (
        <p className="text-sm text-text-body">Check the recorded marks and defense prerequisites.</p>
      )}
    </section>
  );
}
