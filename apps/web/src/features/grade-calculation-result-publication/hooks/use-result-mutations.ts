"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/apiClient";
import { notify } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { USER_ROLES } from "@/constants/roles";
import { resultKeys } from "../constants/result-query-keys";
import { resultService } from "../services/result.service";
import type {
  FinalizeResultPayload,
  IndividualMarkPayload,
  IngestResultsPayload,
  PublishBatchPayload,
  PublishResultPayload,
} from "../types/result.types";
import { requiresResultReview, RESULT_CHANGED } from "../utils/result-errors";
import {
  canIngestResults,
  canPublishResults,
  type ResultActorScope,
} from "../utils/result-permissions";

type ResultWrite =
  | { kind: "edit"; payload: IndividualMarkPayload }
  | { kind: "finalize"; payload: FinalizeResultPayload }
  | { kind: "publish"; payload: PublishResultPayload };

function isCurrentActor(actor: ResultActorScope) {
  const { isAuthenticated, user } = useAuthStore.getState();
  return isAuthenticated &&
    user?.id === actor.id &&
    user.role === actor.role &&
    user.firstLoginCompleted &&
    !user.mustChangePassword;
}

function assertCurrentActor(actor: ResultActorScope) {
  if (!isCurrentActor(actor)) {
    throw new ApiClientError(401, "Your session has changed", "UNAUTHORIZED");
  }
}

export function useIngestResults(actor: ResultActorScope) {
  const client = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: (payload: IngestResultsPayload) => {
      assertCurrentActor(actor);
      if (!canIngestResults(actor.role)) {
        throw new ApiClientError(
          403,
          "Only assigned examiners or Department Heads can ingest submitted defense grades",
          "FORBIDDEN",
        );
      }
      return resultService.ingestResults(payload);
    },
    onSuccess: async (summary) => {
      if (!isCurrentActor(actor)) return;
      await client.invalidateQueries({ queryKey: resultKeys.lists(actor) });

      if (summary.failed > 0 && summary.created === 0) {
        notify.error(`Ingestion completed with ${summary.failed} failed record(s).`);
      } else if (summary.created > 0) {
        notify.success(`Ingested ${summary.created} new draft result(s).`);
      } else if (summary.alreadyExists > 0) {
        notify.info(`All ${summary.alreadyExists} eligible record(s) already exist.`);
      } else if (summary.skipped > 0) {
        notify.info(`Skipped ${summary.skipped} ineligible grading record(s).`);
      } else {
        notify.info("No defense grading records found matching your filters.");
      }
    },
  });
}

export function useValidateResult(actor: ResultActorScope, id: string) {
  const client = useQueryClient();
  const detailKey = resultKeys.detail(actor, id);

  return useMutation({
    retry: false,
    mutationFn: async (version: number) => {
      assertCurrentActor(actor);
      const readiness = await resultService.validateResult(id);
      assertCurrentActor(actor);

      // Readiness does not return its result version. Check the record again
      // before associating the response with the version the user saw.
      await client.cancelQueries({ queryKey: detailKey });
      const latest = await client.fetchQuery({
        queryKey: detailKey,
        queryFn: ({ signal }) => resultService.getResultById(id, signal),
        retry: false,
        staleTime: 0,
      });
      assertCurrentActor(actor);

      if (latest.version !== version) {
        void client.invalidateQueries({ queryKey: resultKeys.lists(actor) });
        throw new ApiClientError(409, RESULT_CHANGED, "CONFLICT");
      }

      return readiness;
    },
  });
}

export function useResultWrite(actor: ResultActorScope, id: string) {
  const client = useQueryClient();
  const detailKey = resultKeys.detail(actor, id);

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: detailKey }),
      client.invalidateQueries({ queryKey: resultKeys.lists(actor) }),
      client.invalidateQueries({ queryKey: resultKeys.history(actor, id) }),
    ]);
  }

  return useMutation({
    retry: false,
    mutationFn: (write: ResultWrite) => {
      assertCurrentActor(actor);
      if (write.kind === "edit") {
        return resultService.updateIndividualMark(id, write.payload);
      }
      if (write.kind === "finalize") {
        return resultService.finalizeResult(id, write.payload);
      }
      if (!canPublishResults(actor.role) || actor.role !== USER_ROLES.DEPARTMENT_HEAD) {
        throw new ApiClientError(
          403,
          "Only Department Heads are authorized to publish finalized results",
          "FORBIDDEN",
        );
      }
      return resultService.publishResult(id, write.payload);
    },
    onSuccess: async (result, write) => {
      if (!isCurrentActor(actor)) return;
      await client.cancelQueries({ queryKey: detailKey });
      if (!isCurrentActor(actor)) return;
      client.setQueryData(detailKey, result);
      notify.success(
        write.kind === "edit"
          ? "Individual mark updated successfully."
          : write.kind === "finalize"
            ? "Result finalized successfully."
            : "Result published successfully.",
      );
      await refresh();
    },
    onError: async (error) => {
      if (isCurrentActor(actor) && requiresResultReview(error)) await refresh();
    },
  });
}

export function usePublishBatchResults(actor: ResultActorScope) {
  const client = useQueryClient();

  return useMutation({
    retry: false,
    mutationFn: (payload: PublishBatchPayload) => {
      assertCurrentActor(actor);
      if (!canPublishResults(actor.role) || actor.role !== USER_ROLES.DEPARTMENT_HEAD) {
        throw new ApiClientError(
          403,
          "Only Department Heads are authorized to publish finalized results",
          "FORBIDDEN",
        );
      }
      return resultService.publishBatch(payload);
    },
    onSuccess: async (summary) => {
      if (!isCurrentActor(actor)) return;
      await client.invalidateQueries({ queryKey: resultKeys.lists(actor) });
      for (const item of summary.items) {
        await client.invalidateQueries({ queryKey: resultKeys.detail(actor, item.id) });
        await client.invalidateQueries({ queryKey: resultKeys.history(actor, item.id) });
      }
      notify.success(`Published ${summary.publishedCount} finalized result(s).`);
    },
    onError: async (error) => {
      if (isCurrentActor(actor) && requiresResultReview(error)) {
        await client.invalidateQueries({ queryKey: resultKeys.lists(actor) });
      }
    },
  });
}
