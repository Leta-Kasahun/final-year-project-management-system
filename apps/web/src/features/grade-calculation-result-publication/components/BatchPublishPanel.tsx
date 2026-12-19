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
import { formatProjectTitle } from "../utils/result-display";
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

  const defenseScopes = useMemo(() => {
    const grouped = new Map<string, { id: string; label: string; count: number }>();
    for (const record of finalizedRecords) {
      const existing = grouped.get(record.defenseRecordId);
      if (existing) {
        existing.count += 1;
      } else {
        grouped.set(record.defenseRecordId, {
          id: record.defenseRecordId,
          label: formatProjectTitle(record),
          count: 1,
        });
      }
    }
    return Array.from(grouped.values()).slice(0, 4);
  }, [finalizedRecords]);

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
      className="space-y-3 border border-border-default bg-bg-surface p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-h4">Batch Result Publication</h2>
        <p className="text-sm text-text-secondary">
          Release all finalized results for an approved defense session or project group atomically so students receive their official marks together.
        </p>
      </div>

      {defenseScopes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border border-border-default bg-bg-main p-3 text-xs text-text-secondary">
          <span className="font-medium text-text-primary">Ready in current view:</span>
          {defenseScopes.map((scope) => (
            <Button
              key={scope.id}
              type="button"
              variant={trimmedDefenseId === scope.id ? "default" : "outline"}
              size="sm"
              className="h-7 rounded-none text-xs"
              onClick={() => {
                setDefenseRecordId(scope.id);
                setGroupId("");
                setConfirming(false);
              }}
            >
              {scope.label} ({scope.count} finalized)
            </Button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <FormField label="Defense Record ID" htmlFor="batch-publish-defense-id">
          <Input
            id="batch-publish-defense-id"
            value={defenseRecordId}
            onChange={(event) => {
              setDefenseRecordId(event.target.value);
              setConfirming(false);
            }}
            placeholder="Select above or enter defense record ID"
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

      {errorMessage && <ErrorAlert title="Batch publication" error={errorMessage} />}

      {lastSummary && (
        <p role="status" className="border border-success/50 bg-success/10 p-3 text-sm text-text-primary">
          Published {lastSummary.publishedCount} result{lastSummary.publishedCount === 1 ? "" : "s"} atomically.
        </p>
      )}

      {confirming ? (
        <div className="space-y-2 border border-brand-primary/40 bg-bg-active p-3">
          <p className="text-sm text-text-primary">
            Confirm atomic publication of <strong>{matchingItems.length}</strong> finalized result{matchingItems.length === 1 ? "" : "s"}. Published results become immediately visible to students and cannot be reversed.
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
              loadingText="Publishing batch…"
              onClick={handleConfirm}
              className="bg-brand-primary text-primary-foreground hover:bg-brand-hover"
            >
              Confirm Batch Publication
            </LoadingButton>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-text-secondary">
            {trimmedDefenseId || trimmedGroupId
              ? `${matchingItems.length} matching finalized result${matchingItems.length === 1 ? "" : "s"} ready`
              : "Select a ready project above or enter a Defense Record / Group ID."}
          </span>
          <Button
            type="button"
            disabled={!canPrepare || mutation.isPending}
            onClick={() => setConfirming(true)}
            className="rounded-none bg-brand-primary text-primary-foreground hover:bg-brand-hover"
          >
            Publish Batch ({matchingItems.length})
          </Button>
        </div>
      )}
    </section>
  );
}
