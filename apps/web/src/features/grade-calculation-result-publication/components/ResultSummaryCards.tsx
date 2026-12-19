"use client";

import { CheckCircle2, ClipboardList, FileCheck, FilePenLine } from "lucide-react";
import { SummaryMetricCard } from "@/shared/components";
import { useResults } from "../hooks/use-result-queries";
import type { ResultStatus } from "../types/result.types";
import type { ResultActorScope } from "../utils/result-permissions";

interface ResultSummaryCardsProps {
  actor: ResultActorScope;
  activeStatus?: ResultStatus | "" | undefined;
  onSelectStatus?: ((status: ResultStatus | "") => void) | undefined;
}

export function ResultSummaryCards({
  actor,
  activeStatus = "",
  onSelectStatus,
}: ResultSummaryCardsProps) {
  const total = useResults(actor, { page: 1, limit: 1 });
  const drafts = useResults(actor, { page: 1, limit: 1, status: "DRAFT" });
  const finalized = useResults(actor, { page: 1, limit: 1, status: "FINALIZED" });
  const published = useResults(actor, { page: 1, limit: 1, status: "PUBLISHED" });

  const cards = [
    { label: "Total results", status: "" as const, query: total, Icon: ClipboardList },
    { label: "Draft results", status: "DRAFT" as const, query: drafts, Icon: FilePenLine },
    { label: "Finalized results", status: "FINALIZED" as const, query: finalized, Icon: FileCheck },
    { label: "Published results", status: "PUBLISHED" as const, query: published, Icon: CheckCircle2 },
  ];

  return (
    <section
      aria-label="Summary of authorized grading records"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map(({ label, status, query, Icon }) => {
        const isSelected = activeStatus === status && Boolean(onSelectStatus);
        return (
          <SummaryMetricCard
            key={label}
            label={label}
            value={query.data?.total}
            icon={Icon}
            isLoading={query.isPending}
            isError={query.isError}
            selected={isSelected}
            onClick={
              onSelectStatus
                ? () => onSelectStatus(status === activeStatus && status !== "" ? "" : status)
                : undefined
            }
          />
        );
      })}
    </section>
  );
}
