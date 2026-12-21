"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, FormSkeleton, SideDrawer } from "@/shared/components";
import { ApiClientError } from "@/lib/apiClient";
import { useResultDetails } from "../hooks/use-result-queries";
import { useResultWrite, useValidateResult } from "../hooks/use-result-mutations";
import type {
  FinalizationReadiness as Readiness,
  ResultRecord,
} from "../types/result.types";
import { getGradeBreakdown } from "../utils/result-display";
import { describeResultError, isMissingResultRoute } from "../utils/result-errors";
import {
  canEditDraft,
  canPublishResults,
  type ResultActorScope,
} from "../utils/result-permissions";
import { FinalizationReadiness } from "./FinalizationReadiness";
import { FinalizeResultDialog } from "./FinalizeResultDialog";
import { GradeBreakdown } from "./GradeBreakdown";
import { IndividualMarkDialog } from "./IndividualMarkDialog";
import { PublishResultDialog } from "./PublishResultDialog";
import { ResultHistory } from "./ResultHistory";
import { ResultInformation } from "./ResultInformation";
import { ResultStatusBadge } from "./ResultStatusBadge";
import type { ResultView } from "./ResultTable";

type Panel =
  | { kind: "details" | "edit" | "history" | "publish" }
  | { kind: "finalize"; readiness: Readiness };

const PANEL_TITLES: Record<Panel["kind"], string> = {
  details: "Result details",
  edit: "Update Individual Mark",
  finalize: "Finalize Result",
  publish: "Publish Result",
  history: "Grading history",
};

function ResultLifecycleBar({
  result,
  validatedReady,
}: {
  result: ResultRecord;
  validatedReady: boolean;
}) {
  const steps = [
    {
      label: "1. Draft",
      done: true,
      active: result.status === "DRAFT" && !validatedReady,
    },
    {
      label: "2. Validated",
      done: result.status !== "DRAFT" || validatedReady,
      active: result.status === "DRAFT" && validatedReady,
    },
    {
      label: "3. Finalized",
      done: result.status === "FINALIZED" || result.status === "PUBLISHED",
      active: result.status === "FINALIZED",
    },
    {
      label: "4. Published",
      done: result.status === "PUBLISHED",
      active: result.status === "PUBLISHED",
    },
  ];

  return (
    <ol
      aria-label="Result publication stages"
      className="grid grid-cols-1 gap-2 sm:grid-cols-4"
    >
      {steps.map((step) => (
        <li
          key={step.label}
          className={`border px-3 py-2 text-xs font-medium ${
            step.active
              ? "border-brand-primary bg-bg-active text-brand-hover"
              : step.done
                ? "border-success/40 bg-success/10 text-text-success"
                : "border-border-default bg-bg-main text-text-secondary"
          }`}
        >
          {step.label}
        </li>
      ))}
    </ol>
  );
}

export function ResultDetails({
  id,
  actor,
  view,
  cycleName,
  returnFocus,
  close,
}: {
  id: string;
  actor: ResultActorScope;
  view: ResultView;
  cycleName?: string | undefined;
  returnFocus: () => HTMLElement | null;
  close: () => void;
}) {
  const query = useResultDetails(actor, id);
  const write = useResultWrite(actor, id);
  const [panelKind, setPanelKind] = useState<Panel["kind"]>("details");
  const inaccessible =
    isMissingResultRoute(query.error) ||
    (query.error instanceof ApiClientError &&
      [401, 403, 404].includes(query.error.statusCode));

  const loaded =
    query.data &&
    !inaccessible &&
    (!query.isFetching || query.isFetchedAfterMount)
      ? query.data
      : undefined;

  return (
    <SideDrawer
      open
      onClose={close}
      size="lg"
      dismissible={!write.isPending}
      finalFocus={returnFocus}
      title={loaded ? PANEL_TITLES[panelKind] : "Result details"}
      subtitle={
        loaded
          ? loaded.studentName
          : "Review recorded grades and finalization status."
      }
      badge={loaded ? <ResultStatusBadge status={loaded.status} /> : null}
      footer={
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={write.isPending}
            onClick={close}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Close
          </Button>
        </div>
      }
    >
      {loaded ? (
        <ResultDetailPanels
          key={loaded.id}
          actor={actor}
          result={loaded}
          view={view}
          cycleName={cycleName}
          busy={query.isFetching || query.isError}
          write={write}
          onPanelKindChange={setPanelKind}
        />
      ) : null}
      {query.isPending || (!query.isFetchedAfterMount && query.isFetching) ? (
        <FormSkeleton fields={4} />
      ) : null}
      {query.isError ? (
        <div className="space-y-3">
          <ErrorAlert
            title="Result unavailable"
            error={describeResultError(
              query.error,
              "Unable to retrieve result details.",
            )}
          />
          <Button
            variant="outline"
            className="rounded-none"
            onClick={() => void query.refetch()}
          >
            Retry details
          </Button>
        </div>
      ) : null}
    </SideDrawer>
  );
}

function ResultDetailPanels({
  actor,
  result,
  view,
  cycleName,
  busy,
  write,
  onPanelKindChange,
}: {
  actor: ResultActorScope;
  result: ResultRecord;
  view: ResultView;
  cycleName?: string | undefined;
  busy: boolean;
  write: ReturnType<typeof useResultWrite>;
  onPanelKindChange: (kind: Panel["kind"]) => void;
}) {
  const editable = canEditDraft(actor.role, result);
  const publishable = canPublishResults(actor.role, result);
  const [panel, setPanel] = useState<Panel>({
    kind:
      view === "history" ||
      (view === "edit" && editable) ||
      (view === "publish" && publishable)
        ? view
        : "details",
  });
  const checked = useRef(false);
  const validation = useValidateResult(actor, result.id);
  const { mutate: validate } = validation;
  const readiness =
    validation.variables === result.version ? validation.data : undefined;
  const blocked = busy || validation.isPending;

  useEffect(() => {
    onPanelKindChange(panel.kind);
  }, [onPanelKindChange, panel.kind]);

  useEffect(() => {
    if (view === "validate" && !checked.current && !blocked) {
      checked.current = true;
      validate(result.version);
    }
  }, [blocked, result.version, validate, view]);

  function showDetails() {
    write.reset();
    setPanel({ kind: "details" });
  }

  async function submit(change: Parameters<typeof write.mutateAsync>[0]) {
    validation.reset();
    try {
      const updated = await write.mutateAsync(change);
      showDetails();
      if (change.kind === "edit") validate(updated.version);
    } catch {
      // The mutation refreshes uncertain outcomes and exposes its error to the dialog.
    }
  }

  return (
    <div className="space-y-4">
      {panel.kind === "details" && (
        <>
          <ResultLifecycleBar
            result={result}
            validatedReady={Boolean(readiness?.isReady)}
          />
          <ResultInformation result={result} cycleName={cycleName} />
          <GradeBreakdown
            grades={{
              ...getGradeBreakdown(result),
              total: readiness?.calculatedTotal ?? result.totalMark,
            }}
            totalLabel={
              result.status === "DRAFT" ? "Draft total" : "Total project mark"
            }
          />
          {result.status !== "DRAFT" && (
            <p className="text-sm text-text-secondary">
              Ordinary grading edits are locked.
            </p>
          )}
          <FinalizationReadiness
            readiness={readiness}
            error={validation.error}
            pending={validation.isPending}
            busy={busy}
            validate={() => validate(result.version)}
          />
          {result.status === "PUBLISHED" && (
            <p className="border border-success/40 bg-success/10 p-3 text-sm text-text-primary">
              This result is published and immutable. No further edits or
              unpublication are permitted.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="rounded-none"
              disabled={busy}
              onClick={() => setPanel({ kind: "history" })}
            >
              View history
            </Button>
            {editable && (
              <Button
                variant="outline"
                className="rounded-none"
                disabled={blocked}
                onClick={() => setPanel({ kind: "edit" })}
              >
                Edit individual mark
              </Button>
            )}
            {editable && (
              <Button
                className="rounded-none bg-accent text-accent-foreground"
                disabled={blocked || !readiness?.isReady}
                onClick={() => {
                  if (readiness?.isReady) {
                    setPanel({ kind: "finalize", readiness });
                  }
                }}
              >
                Finalize result
              </Button>
            )}
            {publishable && !blocked && (
              <Button
                className="rounded-none bg-brand-primary text-primary-foreground hover:bg-brand-hover"
                onClick={() => setPanel({ kind: "publish" })}
              >
                Publish result
              </Button>
            )}
          </div>
          {editable && !readiness?.isReady && (
            <p className="text-xs text-text-secondary">
              Validate result marks above before finalizing.
            </p>
          )}
        </>
      )}
      {panel.kind === "history" && (
        <div className="space-y-4">
          <ResultHistory actor={actor} resultId={result.id} />
          <Button
            variant="outline"
            className="rounded-none"
            onClick={showDetails}
          >
            Back to details
          </Button>
        </div>
      )}
      {panel.kind === "edit" && (
        <IndividualMarkDialog
          result={result}
          pending={write.isPending}
          error={write.error}
          busy={busy}
          close={showDetails}
          save={(payload) => submit({ kind: "edit", payload })}
        />
      )}
      {panel.kind === "finalize" && (
        <FinalizeResultDialog
          result={result}
          readiness={panel.readiness}
          pending={write.isPending}
          error={write.error}
          busy={busy}
          close={showDetails}
          confirm={(payload) => submit({ kind: "finalize", payload })}
        />
      )}
      {panel.kind === "publish" && (
        <PublishResultDialog
          result={result}
          pending={write.isPending}
          error={write.error}
          busy={busy}
          close={showDetails}
          confirm={(payload) => submit({ kind: "publish", payload })}
        />
      )}
    </div>
  );
}
