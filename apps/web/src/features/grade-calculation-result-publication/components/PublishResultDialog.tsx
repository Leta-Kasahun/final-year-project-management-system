"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import type { PublishResultPayload, ResultRecord } from "../types/result.types";
import {
  formatProjectTitle,
  formatUniversityStudentId,
  getGradeBreakdown,
  RESULT_STATUS_LABELS,
} from "../utils/result-display";
import { describeResultError, requiresResultReview, RESULT_CHANGED } from "../utils/result-errors";
import { GradeBreakdown } from "./GradeBreakdown";

export function PublishResultDialog({ result, pending, error, busy, confirm, close }: {
  result: ResultRecord;
  pending: boolean;
  error: unknown;
  busy: boolean;
  confirm: (payload: PublishResultPayload) => Promise<void>;
  close: () => void;
}) {
  const [snapshot] = useState(result);
  const sending = useRef(false);
  const stale = snapshot.version !== result.version || result.status !== "FINALIZED";
  const mustReview = stale || requiresResultReview(error);
  const message = error
    ? describeResultError(error, "Publication could not be confirmed. Review the latest result before trying again.")
    : stale ? RESULT_CHANGED : undefined;

  async function submit() {
    if (sending.current || pending || mustReview || busy) return;
    sending.current = true;
    try {
      await confirm({ expectedVersion: snapshot.version });
    } finally {
      sending.current = false;
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm wrap-anywhere">
        {snapshot.studentName} · {formatUniversityStudentId(snapshot.universityStudentId)} · {formatProjectTitle(snapshot)}
      </p>
      <p className="text-sm">Current status {RESULT_STATUS_LABELS[snapshot.status]}</p>
      <GradeBreakdown
        grades={{ ...getGradeBreakdown(snapshot), total: snapshot.totalMark }}
        totalLabel="Finalized total"
      />
      <p className="border border-border-default bg-bg-active p-3 text-sm text-text-primary">
        Publishing transitions this result from Finalized to Published, makes it visible to the student, and cannot be reversed.
      </p>
      {message && <ErrorAlert title="Publication" error={message} />}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={pending} onClick={close}>
          {mustReview ? "Review latest result" : "Cancel"}
        </Button>
        {!mustReview && (
          <LoadingButton isLoading={pending} disabled={busy} loadingText="Publishing..." onClick={submit}>
            Confirm publication
          </LoadingButton>
        )}
      </div>
    </div>
  );
}
