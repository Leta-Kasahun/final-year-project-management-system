"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Breadcrumbs, ErrorAlert, TableSkeleton } from "@/shared/components";
import { useMyPublishedResults } from "../hooks/use-result-queries";
import type { ResultPage, StudentPublishedResultRecord } from "../types/result.types";
import {
  formatResultTimestamp,
  formatUniversityStudentId,
  getGradeBreakdown,
} from "../utils/result-display";
import { describeResultError } from "../utils/result-errors";
import type { ResultActorScope } from "../utils/result-permissions";
import { GradeBreakdown } from "./GradeBreakdown";
import { ResultPagination } from "./ResultPagination";
import { ResultStatusBadge } from "./ResultStatusBadge";

interface StudentResultsViewProps {
  page: number;
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  data: ResultPage<StudentPublishedResultRecord> | undefined;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export function StudentResultsView({
  page,
  isPending,
  isFetching,
  isError,
  error,
  data,
  onRetry,
  onPageChange,
  onLimitChange,
}: StudentResultsViewProps) {
  return (
    <div className="min-w-0 space-y-5">
      <Breadcrumbs items={[{ label: "My Results" }]} />

      <header className="space-y-1 border border-border-default bg-bg-surface p-4">
        <h1 className="text-h2">My Final Results</h1>
        <p className="text-sm text-text-body">
          View your officially published final defense component marks and authoritative project total.
        </p>
      </header>

      <aside
        aria-label="Publication availability notice"
        className="flex items-start gap-3 border border-border-default border-l-4 border-l-accent bg-bg-active p-4 text-accent"
      >
        <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <p className="text-sm">
          Only officially published results appear here. Draft and finalized-but-unpublished results remain unavailable until released.
        </p>
      </aside>

      <section
        aria-label="Published results"
        aria-busy={isPending || isFetching}
        className="space-y-4"
      >
        {isPending ? (
          <div
            role="status"
            aria-label="Loading published results"
            className="border border-border-default bg-bg-surface"
          >
            <TableSkeleton />
          </div>
        ) : isError ? (
          <div className="space-y-3 border border-border-default bg-bg-surface p-4">
            <ErrorAlert
              title="Published results unavailable"
              error={describeResultError(
                error,
                "Unable to load your published results right now. Please try again.",
              )}
            />
            <Button variant="outline" className="rounded-none" onClick={onRetry}>
              Retry results
            </Button>
          </div>
        ) : !data || data.total === 0 ? (
          <div className="border border-border-default bg-bg-surface p-6">
            <p role="status" className="text-sm font-medium text-text-primary">
              No published results are available yet.
            </p>
            <p className="mt-1 text-sm text-text-body">
              Once your final project result has completed finalization and publication, your official breakdown will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {isFetching && (
              <p role="status" className="text-sm text-text-body">
                Refreshing published results...
              </p>
            )}

            {data.items.map((result) => (
              <Card
                key={result.id}
                className="rounded-none border border-border-default bg-bg-surface py-0 shadow-none"
              >
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b border-border-default px-6 py-4">
                  <div className="space-y-1">
                    <h2 className="text-h4">{result.projectTitle?.trim() || "Untitled project"}</h2>
                    <p className="text-sm text-text-body">
                      {result.studentName} &middot; {formatUniversityStudentId(result.universityStudentId)}
                    </p>
                  </div>
                  <ResultStatusBadge status={result.status} />
                </CardHeader>

                <CardContent className="space-y-4 p-6">
                  <dl className="grid grid-cols-1 gap-3 border border-border-default bg-bg-main p-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-text-body">Academic cycle</dt>
                      <dd className="font-medium text-text-primary">{result.academicCycleName}</dd>
                    </div>
                    <div>
                      <dt className="text-text-body">Project group</dt>
                      <dd className="font-medium text-text-primary">{result.groupName}</dd>
                    </div>
                    <div>
                      <dt className="text-text-body">Published</dt>
                      <dd className="font-medium text-text-primary">
                        {result.publishedAt ? formatResultTimestamp(result.publishedAt) : "—"}
                      </dd>
                    </div>
                  </dl>

                  <GradeBreakdown
                    grades={getGradeBreakdown(result)}
                    title="Official Mark Breakdown"
                    totalLabel="Official Total Mark"
                  />
                </CardContent>
              </Card>
            ))}

            {data.total > 0 && page <= data.totalPages && (
              <div className="border border-border-default bg-bg-surface">
                <ResultPagination
                  pagination={data}
                  label="published results"
                  onPageChange={onPageChange}
                  onLimitChange={onLimitChange}
                />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export function StudentResultsWorkspace({ actor }: { actor: ResultActorScope }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const query = useMyPublishedResults(actor, { page, limit });

  const totalPages = query.data?.totalPages;
  if (totalPages !== undefined && page > totalPages) {
    setPage(totalPages);
  }

  return (
    <StudentResultsView
      page={page}
      isPending={query.isPending}
      isFetching={query.isFetching}
      isError={query.isError}
      error={query.error}
      data={query.data}
      onRetry={() => void query.refetch()}
      onPageChange={setPage}
      onLimitChange={(nextLimit) => {
        setPage(1);
        setLimit(nextLimit);
      }}
    />
  );
}
