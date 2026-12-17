"use client";

import { ClipboardList, FileCheck, FilePenLine } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useResults } from "../hooks/use-result-queries";
import type { ResultActorScope } from "../utils/result-permissions";

export function ResultSummaryCards({ actor }: { actor: ResultActorScope }) {
  const total = useResults(actor, { page: 1, limit: 1 });
  const drafts = useResults(actor, { page: 1, limit: 1, status: "DRAFT" });
  const finalized = useResults(actor, { page: 1, limit: 1, status: "FINALIZED" });

  return (
    <section aria-label="Summary of authorized grading records" className="grid gap-3 sm:grid-cols-3">
      {[
        { label: "Total results", query: total, Icon: ClipboardList },
        { label: "Draft results", query: drafts, Icon: FilePenLine },
        { label: "Finalized results", query: finalized, Icon: FileCheck },
      ].map(({ label, query, Icon }) => (
        <Card key={label} className="rounded-none border border-border-default py-4 ring-0">
          <CardContent className="flex items-start gap-3">
            <div className="bg-bg-active p-2 text-accent"><Icon size={20} aria-hidden="true" /></div>
            <div className="min-w-0">
              <h2 className="text-sm font-medium text-text-body">{label}</h2>
              {query.isPending ? (
                <Skeleton role="status" aria-label="Loading count" className="mt-2 h-6 w-12 rounded-none" />
              ) : (
                <p className="text-xl font-semibold text-text-primary">
                  {query.isError ? "Unavailable" : query.data?.total}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
