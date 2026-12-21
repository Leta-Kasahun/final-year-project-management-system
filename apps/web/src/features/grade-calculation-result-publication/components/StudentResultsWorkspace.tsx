"use client";

import Link from "next/link";
import { useState } from "react";
import { Info, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ROUTES } from "@/constants/routes";
import { Breadcrumbs, ErrorAlert, TableSkeleton } from "@/shared/components";
import {
  ADVISOR_EVALUATION_CP6,
  ADVISOR_EVALUATION_CRITERIA,
  ADVISOR_EVALUATION_TOTAL_MAX,
} from "../constants/advisor-evaluation.constants";
import { GRADING_LIMITS } from "../constants/grading.constants";
import { useMyPublishedResults } from "../hooks/use-result-queries";
import type {
  ResultPage,
  StudentAdvisorEvaluationBreakdown,
  StudentPublishedResultRecord,
} from "../types/result.types";
import {
  formatMark,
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

function StudentAdvisorBreakdownCard({
  breakdown,
}: {
  breakdown: StudentAdvisorEvaluationBreakdown;
}) {
  const criterionMarks = {
    cp1: breakdown.cp1Mark,
    cp2: breakdown.cp2Mark,
    cp3: breakdown.cp3Mark,
    cp4: breakdown.cp4Mark,
    cp5: breakdown.cp5Mark,
  } as const;

  return (
    <section
      aria-label="Advisor evaluation breakdown"
      className="space-y-3 border border-border-default bg-bg-main p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-text-primary">
          Advisor Evaluation Criteria (CP1–CP6)
        </h3>
        <span className="text-sm font-semibold tabular-nums text-text-primary">
          {formatMark(breakdown.individualMark, ADVISOR_EVALUATION_TOTAL_MAX)}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {ADVISOR_EVALUATION_CRITERIA.map((criterion) => (
          <div key={criterion.key} className="border border-border-default bg-bg-surface p-3">
            <p className="text-xs font-semibold text-text-primary">{criterion.label}</p>
            <p className="text-xs text-text-secondary">{criterion.name}</p>
            <p className="mt-1.5 text-sm font-semibold tabular-nums text-text-primary">
              {formatMark(criterionMarks[criterion.key], criterion.max)}
            </p>
          </div>
        ))}
        <div className="border border-border-default bg-bg-surface p-3">
          <p className="text-xs font-semibold text-text-primary">{ADVISOR_EVALUATION_CP6.label}</p>
          <p className="text-xs text-text-secondary">{ADVISOR_EVALUATION_CP6.name}</p>
          <p className="mt-1.5 text-sm font-semibold tabular-nums text-text-primary">
            {formatMark(breakdown.cp6Mark, ADVISOR_EVALUATION_CP6.max)}
          </p>
        </div>
      </div>
    </section>
  );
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
  const hasPublishedResults = Boolean(data && data.total > 0);

  return (
    <div className="min-w-0 space-y-5">
      <div className="print:hidden">
        <Breadcrumbs items={[{ label: "My Results" }]} />
      </div>

      <header className="flex flex-wrap items-start justify-between gap-4 border border-border-default bg-bg-surface p-4">
        <div className="space-y-1">
          <h1 className="text-h2">My Final Results</h1>
          <p className="text-sm text-text-body">
            View your officially published final defense component marks and authoritative project total.
          </p>
        </div>
        {hasPublishedResults && (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Link
              href={ROUTES.APPEALS.STUDENT}
              className="inline-flex h-9 items-center border border-brand-primary bg-bg-surface px-3 text-sm font-medium text-accent hover:bg-bg-active rounded-none"
            >
              Result Appeals
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              className="rounded-none"
            >
              <Printer className="size-4" aria-hidden="true" />
              <span>Print Official Result</span>
            </Button>
          </div>
        )}
      </header>

      {!isPending && !isError && !hasPublishedResults && (
        <aside
          aria-label="Publication availability notice"
          className="flex items-start gap-3 border border-border-default border-l-4 border-l-accent bg-bg-active p-4 text-accent print:hidden"
        >
          <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="text-sm">
            Only officially published results appear here. Draft and finalized-but-unpublished results remain unavailable until released.
          </p>
        </aside>
      )}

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
              <p role="status" className="text-sm text-text-body print:hidden">
                Refreshing published results...
              </p>
            )}

            {data.items.map((result) => (
              <Card
                key={result.id}
                className="rounded-none border border-border-default bg-bg-surface py-0 shadow-none print:break-inside-avoid"
              >
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 border-b border-border-default px-6 py-4">
                  <div className="space-y-1">
                    <h2 className="text-h4">{result.projectTitle?.trim() || "Untitled project"}</h2>
                    <p className="text-sm text-text-body">
                      {result.studentName} &middot; {formatUniversityStudentId(result.universityStudentId)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="border border-brand-primary/40 bg-bg-active px-3 py-1.5 text-right">
                      <span className="block text-[11px] font-medium uppercase tracking-wide text-accent">
                        Official Total
                      </span>
                      <span className="text-lg font-semibold tabular-nums text-text-primary">
                        {formatMark(result.totalMark, GRADING_LIMITS.TOTAL_MAX)}
                      </span>
                    </div>
                    <ResultStatusBadge status={result.status} />
                  </div>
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

                  {result.advisorEvaluationBreakdown && (
                    <StudentAdvisorBreakdownCard breakdown={result.advisorEvaluationBreakdown} />
                  )}
                </CardContent>
              </Card>
            ))}

            {data.total > 0 && page <= data.totalPages && data.totalPages > 1 && (
              <div className="border border-border-default bg-bg-surface print:hidden">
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
  const maxPage = totalPages !== undefined ? Math.max(1, totalPages) : undefined;
  if (maxPage !== undefined && page > maxPage) {
    setPage(maxPage);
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
