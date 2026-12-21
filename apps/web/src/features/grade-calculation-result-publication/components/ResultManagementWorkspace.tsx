"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Info, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isModule10MockEnabled } from "@/config/env";
import { USER_ROLES } from "@/constants/roles";
import { useDebounce } from "@/hooks";
import { ErrorAlert, PageHeader, TableSkeleton } from "@/shared/components";
import { useResultCycles, useResults } from "../hooks/use-result-queries";
import { describeResultError, isMissingResultRoute } from "../utils/result-errors";
import { canIngestResults, canPublishResults, type ResultWorkspaceActorScope } from "../utils/result-permissions";
import { BatchPublishPanel } from "./BatchPublishPanel";
import { ResultDetails } from "./ResultDetails";
import { ResultIngestionPanel } from "./ResultIngestionPanel";
import { ResultPagination } from "./ResultPagination";
import { ResultTable, type ResultView } from "./ResultTable";
import { emptyResultFilters, getResultStatus, isValidFilterId, ResultTableToolbar } from "./ResultTableToolbar";

const PAGE_LIMIT_OPTIONS = new Set([10, 25, 50, 100]);

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function ResultManagementWorkspace({ actor }: { actor: ResultWorkspaceActorScope }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState(() => ({
    search: searchParams.get("search") ?? "",
    status: getResultStatus(searchParams.get("status") ?? "") ?? "",
    academicCycleId: searchParams.get("cycle") ?? "",
    groupId: searchParams.get("groupId") ?? "",
  }));
  const [page, setPage] = useState(() => parsePositiveInt(searchParams.get("page"), 1));
  const [limit, setLimit] = useState(() => {
    const parsed = parsePositiveInt(searchParams.get("limit"), 10);
    return PAGE_LIMIT_OPTIONS.has(parsed) ? parsed : 10;
  });
  const [selected, setSelected] = useState<{ id: string; view: ResultView }>();
  const [showIngestionPanel, setShowIngestionPanel] = useState(false);
  const [showBatchPublishPanel, setShowBatchPublishPanel] = useState(false);

  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.search.trim()) next.set("search", filters.search.trim());
    if (filters.status) next.set("status", filters.status);
    if (filters.academicCycleId.trim()) next.set("cycle", filters.academicCycleId.trim());
    if (filters.groupId.trim()) next.set("groupId", filters.groupId.trim());
    if (page > 1) next.set("page", String(page));
    if (limit !== 10) next.set("limit", String(limit));

    const queryStr = next.toString();
    const target = queryStr ? `${pathname}?${queryStr}` : pathname;
    router.replace(target, { scroll: false });
  }, [filters, page, limit, pathname, router]);
  const trigger = useRef<HTMLElement | null>(null);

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
    ...(debouncedGroup ? { groupId: debouncedGroup } : {}),
  }, filtersValid && filtersSettled);
  const cyclesQuery = useResultCycles(actor);

  const cycleNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const cycle of cyclesQuery.data?.cycles ?? []) {
      map[cycle.id] = cycle.name;
    }
    return map;
  }, [cyclesQuery.data?.cycles]);

  const totalPages = query.data?.totalPages;
  const maxPage = totalPages !== undefined ? Math.max(1, totalPages) : undefined;
  if (maxPage !== undefined && filtersSettled && page > maxPage) {
    setPage(maxPage);
  }

  const examiner = actor.role === USER_ROLES.EXAMINER_COMMITTEE;
  const title = examiner ? "Result Management" : "Result Monitoring";
  const hasFilters = Boolean(search || status || academicCycleId || groupId);
  const unavailable = isMissingResultRoute(query.error);
  const allowIngest = canIngestResults(actor.role);
  const allowBatchPublish = canPublishResults(actor.role);
  const showCycle = !debouncedCycle;

  function resetFilters() {
    setFilters(emptyResultFilters);
    setPage(1);
  }

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        title={title}
        description={
          examiner
            ? "Synchronize assigned defense grades, validate marks, and finalize eligible results."
            : allowBatchPublish
              ? "Synchronize submitted grades, monitor finalization readiness, and publish finalized results."
              : "Monitor grading records, review finalization readiness, and inspect grading history."
        }
      />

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
          <ResultTableToolbar
            filters={filters}
            cycles={cyclesQuery.data?.cycles}
            activeCycleId={cyclesQuery.data?.activeCycle?.id}
            onChange={(next) => { setFilters(next); setPage(1); }}
            onReset={resetFilters}
            extraActions={
              allowIngest || allowBatchPublish ? (
                <>
                  {allowIngest && (
                    <Button
                      type="button"
                      variant={showIngestionPanel ? "default" : "outline"}
                      aria-expanded={showIngestionPanel}
                      onClick={() => setShowIngestionPanel((prev) => !prev)}
                      className={
                        showIngestionPanel
                          ? "h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-none bg-[#48B5E8] px-3 text-xs font-medium text-white hover:bg-[#279FD8]"
                          : "h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-none border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#334155] hover:bg-[#F0F9FF] hover:text-[#0F172A]"
                      }
                    >
                      <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
                      <span>Sync Grades</span>
                    </Button>
                  )}
                  {allowBatchPublish && (
                    <Button
                      type="button"
                      variant={showBatchPublishPanel ? "default" : "outline"}
                      aria-expanded={showBatchPublishPanel}
                      onClick={() => setShowBatchPublishPanel((prev) => !prev)}
                      className={
                        showBatchPublishPanel
                          ? "h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-none bg-[#48B5E8] px-3 text-xs font-medium text-white hover:bg-[#279FD8]"
                          : "h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-none border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#334155] hover:bg-[#F0F9FF] hover:text-[#0F172A]"
                      }
                    >
                      <Send className="size-4 shrink-0" aria-hidden="true" />
                      <span>Batch Publish</span>
                    </Button>
                  )}
                </>
              ) : undefined
            }
          />
          {allowIngest && showIngestionPanel && <ResultIngestionPanel actor={actor} />}
          {allowBatchPublish && showBatchPublishPanel && (
            <BatchPublishPanel actor={actor} records={query.data?.items ?? []} />
          )}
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
            <Button variant="outline" className="rounded-none" onClick={() => void query.refetch()}>Retry results</Button>
          </div>
        ) : (
          <>
            {query.isFetching && <p role="status" className="px-4 py-2 text-sm text-text-secondary">Refreshing results…</p>}
            {query.data.total > 0 && page <= query.data.totalPages ? (
              <ResultTable
                records={query.data.items}
                role={actor.role}
                search={debouncedSearch}
                cycleNames={cycleNames}
                showCycle={showCycle}
                open={(id, view, source) => {
                  trigger.current = source;
                  setSelected({ id, view });
                }}
              />
            ) : (
              <div className="space-y-3 p-4">
                <p role="status">
                  {page > query.data.totalPages ? "Updating pagination…" : hasFilters ? "No results match your current search or filters." : "No grading records are available."}
                </p>
                {hasFilters && !query.data.total && (
                  <Button variant="outline" className="rounded-none" onClick={resetFilters}>Clear filters</Button>
                )}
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
          cycleName={(() => {
            const match = query.data?.items.find((item) => item.id === selected.id);
            return match ? cycleNames[match.academicCycleId] : undefined;
          })()}
          returnFocus={() => (trigger.current?.isConnected ? trigger.current : null)}
          close={() => setSelected(undefined)}
        />
      )}
    </div>
  );
}
