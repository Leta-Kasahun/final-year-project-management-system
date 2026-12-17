"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, LoadingButton } from "@/shared/components";
import { GRADING_LIMITS } from "../constants/grading.constants";
import { individualMarkSchema } from "../schemas/result.schema";
import type { IndividualMarkPayload, ResultRecord } from "../types/result.types";
import { formatMark, formatUniversityStudentId } from "../utils/result-display";
import { describeResultError, requiresResultReview, RESULT_CHANGED } from "../utils/result-errors";
import { GradeComponentField } from "./GradeComponentField";

export function IndividualMarkDialog({ result, pending, error, busy, save, close }: {
  result: ResultRecord;
  pending: boolean;
  error: unknown;
  busy: boolean;
  save: (payload: IndividualMarkPayload) => Promise<void>;
  close: () => void;
}) {
  const id = useId();
  const [original] = useState(result);
  const [mark, setMark] = useState(String(original.individualMark ?? ""));
  const [fieldError, setFieldError] = useState<string>();
  const sending = useRef(false);
  const stale = original.version !== result.version || result.status !== "DRAFT";
  const mustReview = stale || requiresResultReview(error);
  const message = error
    ? describeResultError(error, "The update could not be confirmed. Review the latest result before trying again.")
    : stale ? RESULT_CHANGED : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || pending || mustReview || busy) return;

    const parsed = individualMarkSchema.safeParse(mark);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }

    sending.current = true;
    try {
      await save({ individualMark: parsed.data, expectedVersion: original.version });
    } finally {
      sending.current = false;
    }
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
      <p className="text-sm wrap-anywhere">
        {original.studentName} · {formatUniversityStudentId(original.universityStudentId)} · Grade {original.gradeId}
      </p>
      <p className="text-sm">Current mark {formatMark(original.individualMark, GRADING_LIMITS.INDIVIDUAL_MAX)}</p>
      {message && <ErrorAlert title="Mark update" error={message} />}
      <GradeComponentField
        id={id}
        label="Individual mark"
        value={mark}
        max={GRADING_LIMITS.INDIVIDUAL_MAX}
        error={fieldError}
        disabled={pending}
        onChange={(value) => { setMark(value); setFieldError(undefined); }}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={close}>
          {mustReview ? "Review latest result" : "Cancel"}
        </Button>
        <LoadingButton type="submit" variant="default" isLoading={pending} disabled={mustReview || busy} loadingText="Saving…">
          Save mark
        </LoadingButton>
      </div>
    </form>
  );
}
