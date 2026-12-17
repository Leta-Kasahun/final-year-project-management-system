"use client";

import { useRef, useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isModule10MockEnabled } from "@/config/env";
import { USER_ROLES } from "@/constants/roles";
import { useDebounce } from "@/hooks";
import { Breadcrumbs, ErrorAlert, TableSkeleton } from "@/shared/components";
import { useResultCycles, useResults } from "../hooks/use-result-queries";
import { describeResultError, isMissingResultRoute } from "../utils/result-errors";
import { canIngestResults, canPublishResults, type ResultWorkspaceActorScope } from "../utils/result-permissions";
import { BatchPublishPanel } from "./BatchPublishPanel";
import { ResultDetails } from "./ResultDetails";
import { ResultIngestionPanel } from "./ResultIngestionPanel";
import { ResultPagination } from "./ResultPagination";
import { ResultSummaryCards } from "./ResultSummaryCards";
import { ResultTable, type ResultView } from "./ResultTable";
import { emptyResultFilters, getResultStatus, isValidFilterId, ResultTableToolbar } from "./ResultTableToolbar";

export function ResultManagementWorkspace({ actor }: { actor: ResultWorkspaceActorScope }) {
  const [filters, setFilters] = useState(emptyResultFilters);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selected, setSelected] = useState<{ id: string; view: ResultView }>();
  const [useActiveCycle, setUseActiveCycle] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const search = filters.search.trim();
  const groupId = filters.groupId.trim();
  const academicCycleId = filters.academicCycleId.trim();
  const debouncedSearch = useDebounce(search);
  const debouncedGroup = useDebounce(groupId);
  const debouncedCycle = useDebounce(academicCycleId);
  const status = getResultStatus(filters.status);
  const filtersValid = isValidFilterId(academicCycleId) && isValidFilterId(groupId);
  const filtersSettled = search === debouncedSearch && groupId === debouncedGroup && academicCycleId === debouncedCycle;
  const query = useResults(actor, {
    page,
    limit,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status ? { status } : {}),
    ...(debouncedCycle ? { academicCycleId: debouncedCycle } : {}),
    ...(useActiveCycle && !debouncedCycle ? { useActiveCycle: true } : {}),
    ...(debouncedGroup ? { groupId: debouncedGroup } : {}),
  }, filtersValid && filtersSettled);
  const cyclesQuery = useResultCycles(actor);

  const totalPages = query.data?.totalPages;
  if (totalPages !== undefined && filtersSettled && page > totalPages) setPage(totalPages);

  const examiner = actor.role === USER_ROLES.EXAMINER_COMMITTEE;
  const title = examiner ? "Result Management" : "Result Monitoring";
  const hasFilters = Boolean(search || status || academicCycleId || groupId);
  const unavailable = isMissingResultRoute(query.error);

  function resetFilters() {
    setFilters(emptyResultFilters);
    setPage(1);
  }

  return (
    <div className="min-w-0 space-y-5">
      <Breadcrumbs items={[{ label: title }]} />
      <header className="space-y-1">
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        <p className="text-text-body">
          {examiner
            ? "Review assigned grading records, validate marks and finalize eligible results."
            : canPublishResults(actor.role)
              ? "Ingest submitted grades, monitor finalization readiness, and publish finalized results."
              : "Monitor grading records, review finalization readiness and inspect grading history."}
        </p>
      </header>
      {cyclesQuery.data?.activeCycle && (
        <aside aria-label="Active academic cycle" className="flex flex-wrap items-center justify-between gap-3 border border-border-default bg-bg-surface p-3 text-sm">
          <span>
            Active academic cycle: <strong>{cyclesQuery.data.activeCycle.name}</strong> ({cyclesQuery.data.activeCycle.id})
          </span>
          <Button
            type="button"
            variant={useActiveCycle && !debouncedCycle ? "default" : "outline"}
            size="sm"
            className="rounded-none"
            onClick={() => {
              setUseActiveCycle((prev) => !prev);
              setPage(1);
            }}
          >
            {useActiveCycle && !debouncedCycle ? "Showing active cycle" : "Filter active cycle"}
          </Button>
        </aside>
      )}
      {isModule10MockEnabled && (
        <aside aria-label="Development mode" className="flex items-start gap-3 border border-border-default border-l-4 border-l-accent bg-bg-active p-4 text-accent">
          <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-sm">
            <strong>Development mode.</strong> These fictional records are for testing. Changes reset when the backend restarts.
          </p>
        </aside>
      )}
      {!unavailable && (
        <>
          {canIngestResults(actor.role) && <ResultIngestionPanel actor={actor} />}
          {canPublishResults(actor.role) && <BatchPublishPanel actor={actor} records={query.data?.items ?? []} />}
          <ResultSummaryCards actor={actor} />
          <ResultTableToolbar
            filters={filters}
            onChange={(next) => { setFilters(next); setPage(1); }}
            onReset={resetFilters}
          />
        </>
      )}
      <section aria-label="Result records" aria-busy={filtersValid && (!filtersSettled || query.isFetching)} className="min-w-0 border border-border-default bg-bg-surface">
        {!filtersValid ? (
          <p role="status" className="p-4">Correct the highlighted filters to retrieve results.</p>
        ) : !filtersSettled || query.isPending ? (
          <div role="status" aria-label="Loading results"><TableSkeleton /></div>
        ) : query.isError ? (
          <div className="space-y-3 p-4">
            <ErrorAlert title="Results unavailable" error={describeResultError(query.error, "Unable to retrieve results. Please check the backend connection and try again.")} />
            <Button variant="outline" onClick={() => void query.refetch()}>Retry results</Button>
          </div>
        ) : (
          <>
            {query.isFetching && <p role="status" className="px-4 py-2 text-sm">Refreshing results…</p>}
            {query.data.total > 0 && page <= query.data.totalPages ? (
              <ResultTable records={query.data.items} role={actor.role} search={debouncedSearch} open={(id, view, source) => {
                trigger.current = source;
                setSelected({ id, view });
              }} />
            ) : (
              <div className="space-y-3 p-4">
                <p role="status">
                  {page > query.data.totalPages ? "Updating pagination…" : hasFilters ? "No results match your current search or filters." : "No grading records are available."}
                </p>
                {hasFilters && !query.data.total && <Button variant="outline" onClick={resetFilters}>Clear filters</Button>}
              </div>
            )}
            {page <= query.data.totalPages && (
              <ResultPagination pagination={query.data} label="results" onPageChange={setPage} onLimitChange={(value) => {
                setPage(1);
                setLimit(value);
              }} />
            )}
          </>
        )}
      </section>
      {selected && (
        <ResultDetails
          id={selected.id}
          actor={actor}
          view={selected.view}
          returnFocus={() => trigger.current?.isConnected ? trigger.current : heading.current}
          close={() => setSelected(undefined)}
        />
      )}
    </div>
  );
}
