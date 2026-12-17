"use client";

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorAlert, FormField, LoadingButton } from "@/shared/components";
import { usePublishBatchResults } from "../hooks/use-result-mutations";
import type {
  PublishBatchPayload,
  PublishBatchSummary,
  ResultRecord,
} from "../types/result.types";
import { describeResultError } from "../utils/result-errors";
import { canPublishResults, type ResultActorScope } from "../utils/result-permissions";

export function BatchPublishPanel({ actor, records }: {
  actor: ResultActorScope;
  records: ResultRecord[];
}) {
  const mutation = usePublishBatchResults(actor);
  const [defenseRecordId, setDefenseRecordId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [lastSummary, setLastSummary] = useState<PublishBatchSummary | null>(null);
  const sending = useRef(false);

  const finalizedRecords = useMemo(
    () => records.filter((record) => record.status === "FINALIZED"),
    [records],
  );

  const trimmedDefenseId = defenseRecordId.trim();
  const trimmedGroupId = groupId.trim();

  const matchingItems = useMemo(() => {
    if (!trimmedDefenseId && !trimmedGroupId) return [];
    return finalizedRecords.filter((record) => {
      if (trimmedDefenseId && record.defenseRecordId !== trimmedDefenseId) return false;
      if (trimmedGroupId && record.groupId !== trimmedGroupId) return false;
      return true;
    });
  }, [finalizedRecords, trimmedDefenseId, trimmedGroupId]);

  if (!canPublishResults(actor.role)) {
    return null;
  }

  const canPrepare = Boolean((trimmedDefenseId || trimmedGroupId) && matchingItems.length > 0);
  const errorMessage = mutation.error
    ? describeResultError(mutation.error, "Batch publication failed. No results were published.")
    : undefined;

  async function handleConfirm() {
    if (sending.current || mutation.isPending || !canPrepare) return;
    sending.current = true;
    setLastSummary(null);
    const payload: PublishBatchPayload = {
      ...(trimmedDefenseId ? { defenseRecordId: trimmedDefenseId } : {}),
      ...(trimmedGroupId ? { groupId: trimmedGroupId } : {}),
      items: matchingItems.map((record) => ({
        resultId: record.id,
        expectedVersion: record.version,
      })),
    };
    try {
      const summary = await mutation.mutateAsync(payload);
      setLastSummary(summary);
      setConfirming(false);
    } finally {
      sending.current = false;
    }
  }

  return (
    <section
      aria-label="Batch result publication"
      className="border border-border-default bg-bg-surface p-4 space-y-3"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-text-primary">Batch Result Publication</h2>
        <p className="text-sm text-text-secondary">
          Publish all Finalized results for an approved defense record or project group atomically.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <FormField label="Defense Record ID" htmlFor="batch-publish-defense-id">
          <Input
            id="batch-publish-defense-id"
            value={defenseRecordId}
            onChange={(event) => {
              setDefenseRecordId(event.target.value);
              setConfirming(false);
            }}
            placeholder="Optional defense record ID"
            className="rounded-none"
          />
        </FormField>
        <FormField label="Project Group ID" htmlFor="batch-publish-group-id">
          <Input
            id="batch-publish-group-id"
            value={groupId}
            onChange={(event) => {
              setGroupId(event.target.value);
              setConfirming(false);
            }}
            placeholder="Optional project group ID"
            className="rounded-none"
          />
        </FormField>
      </div>

      {finalizedRecords.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
          <span>Quick fill from loaded Finalized results:</span>
          {Array.from(new Set(finalizedRecords.map((r) => r.defenseRecordId))).slice(0, 3).map((id) => (
            <Button
              key={id}
              type="button"
              variant="outline"
              size="sm"
              className="rounded-none h-7 text-xs"
              onClick={() => {
                setDefenseRecordId(id);
                setGroupId("");
                setConfirming(false);
              }}
            >
              Defense {id}
            </Button>
          ))}
        </div>
      )}

      {errorMessage && <ErrorAlert title="Batch publication" error={errorMessage} />}

      {lastSummary && (
        <p className="border border-border-default bg-bg-active p-3 text-sm text-text-primary">
          Published {lastSummary.publishedCount} result{lastSummary.publishedCount === 1 ? "" : "s"} atomically.
        </p>
      )}

      {confirming ? (
        <div className="border border-border-default bg-bg-active p-3 space-y-2">
          <p className="text-sm text-text-primary">
            Confirm atomic publication of {matchingItems.length} Finalized result{matchingItems.length === 1 ? "" : "s"}. This action cannot be reversed.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => setConfirming(false)}
              className="rounded-none"
            >
              Cancel
            </Button>
            <LoadingButton
              isLoading={mutation.isPending}
              loadingText="Publishing batch..."
              onClick={handleConfirm}
              className="rounded-none"
            >
              Confirm Batch Publication
            </LoadingButton>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-text-secondary">
            {trimmedDefenseId || trimmedGroupId
              ? `${matchingItems.length} matching Finalized result${matchingItems.length === 1 ? "" : "s"} ready`
              : "Enter a Defense Record ID or Project Group ID to select Finalized results."}
          </span>
          <Button
            type="button"
            disabled={!canPrepare || mutation.isPending}
            onClick={() => setConfirming(true)}
            className="rounded-none"
          >
            Publish Batch ({matchingItems.length})
          </Button>
        </div>
      )}
    </section>
  );
}
