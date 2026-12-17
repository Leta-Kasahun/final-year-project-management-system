"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { isModule10MockEnabled } from "@/config/env";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import type { FinalizationReadiness, FinalizeResultPayload, ResultRecord } from "../types/result.types";
import {
  formatProjectTitle,
  formatUniversityStudentId,
  getGradeBreakdown,
  RESULT_STATUS_LABELS,
} from "../utils/result-display";
import { describeResultError, requiresResultReview, RESULT_CHANGED } from "../utils/result-errors";
import { GradeBreakdown } from "./GradeBreakdown";

export function FinalizeResultDialog({ result, readiness, pending, error, busy, confirm, close }: {
  result: ResultRecord;
  readiness: FinalizationReadiness;
  pending: boolean;
  error: unknown;
  busy: boolean;
  confirm: (payload: FinalizeResultPayload) => Promise<void>;
  close: () => void;
}) {
  const [snapshot] = useState({ result, readiness });
  const sending = useRef(false);
  const stale = snapshot.result.version !== result.version || result.status !== "DRAFT";
  const mustReview = stale || requiresResultReview(error) || !snapshot.readiness.isReady;
  const message = error
    ? describeResultError(error, "Finalization could not be confirmed. Review the latest result before trying again.")
    : stale ? RESULT_CHANGED : undefined;

  async function submit() {
    if (sending.current || pending || mustReview || busy) return;
    sending.current = true;
    try {
      await confirm({ expectedVersion: snapshot.result.version });
    } finally {
      sending.current = false;
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm wrap-anywhere">
        {snapshot.result.studentName} · {formatUniversityStudentId(snapshot.result.universityStudentId)} · {formatProjectTitle(snapshot.result)}
      </p>
      <p className="text-sm">Current status {RESULT_STATUS_LABELS[snapshot.result.status]}</p>
      <GradeBreakdown
        grades={{ ...getGradeBreakdown(snapshot.result), total: snapshot.readiness.calculatedTotal }}
        totalLabel="Validated draft total"
      />
      <p className="border border-border-default bg-bg-active p-3 text-sm text-text-primary">
        The server checks the grades, calculates the final total, locks ordinary edits and records the change in grading history.
        The result remains unpublished.{isModule10MockEnabled ? " Changes to these development records reset when the backend restarts." : ""}
      </p>
      {message && <ErrorAlert title="Finalization" error={message} />}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={pending} onClick={close}>{mustReview ? "Review latest result" : "Cancel"}</Button>
        <LoadingButton
          className="bg-accent text-accent-foreground"
          loadingText="Finalizing…"
          isLoading={pending}
          disabled={mustReview || busy}
          onClick={() => void submit()}
        >
          Confirm finalization
        </LoadingButton>
      </div>
    </div>
  );
}
