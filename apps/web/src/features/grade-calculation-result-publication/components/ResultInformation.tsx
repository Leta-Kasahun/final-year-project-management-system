import type { ReactNode } from "react";
import type { ResultRecord } from "../types/result.types";
import {
  formatProjectTitle,
  formatResultTimestamp,
  formatUniversityStudentId,
} from "../utils/result-display";
import { ResultStatusBadge } from "./ResultStatusBadge";

export function ResultInformation({
  result,
  cycleName,
}: {
  result: ResultRecord;
  cycleName?: string | undefined;
}) {
  const primaryFields: [string, ReactNode][] = [
    ["University student ID", formatUniversityStudentId(result.universityStudentId)],
    ["Project title", formatProjectTitle(result)],
    ["Academic cycle", cycleName ?? result.academicCycleId],
    ["Status", <ResultStatusBadge key="status" status={result.status} />],
    ["Result version", `v${result.version}`],
  ];
  if (result.finalizedAt) primaryFields.push(["Finalized on", formatResultTimestamp(result.finalizedAt)]);
  if (result.publishedAt) primaryFields.push(["Published on", formatResultTimestamp(result.publishedAt)]);

  const technicalFields: [string, ReactNode][] = [
    ["Student profile ID", result.studentProfileId],
    ["Student user ID", result.studentUserId],
    ["Approved title ID", result.approvedTitleId ?? "Not assigned"],
    ["Group ID", result.groupId],
    ["Academic cycle ID", result.academicCycleId],
    ["Grade ID", result.gradeId],
    ["Defense record ID", result.defenseRecordId],
    ["Source grade version", result.sourceGradeVersion],
  ];
  if (result.finalizedById) technicalFields.push(["Finalized by", result.finalizedById]);
  if (result.publishedById) technicalFields.push(["Published by", result.publishedById]);

  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-1 gap-3 border border-border-default bg-bg-main p-4 sm:grid-cols-3">
        {primaryFields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-text-secondary">{label}</dt>
            <dd className="font-medium wrap-anywhere text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>

      <details className="border border-border-default bg-bg-surface">
        <summary className="cursor-pointer px-4 py-2.5 text-xs font-medium text-text-secondary hover:bg-bg-hover">
          Technical reference IDs
        </summary>
        <dl className="grid grid-cols-2 gap-3 border-t border-border-default bg-bg-main p-4 sm:grid-cols-3">
          {technicalFields.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-text-secondary">{label}</dt>
              <dd className="font-mono text-xs wrap-anywhere text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
