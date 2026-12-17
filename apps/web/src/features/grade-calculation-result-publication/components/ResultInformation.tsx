import type { ReactNode } from "react";
import type { ResultRecord } from "../types/result.types";
import {
  formatProjectTitle,
  formatResultTimestamp,
  formatUniversityStudentId,
} from "../utils/result-display";
import { ResultStatusBadge } from "./ResultStatusBadge";

export function ResultInformation({ result }: { result: ResultRecord }) {
  const fields: [string, ReactNode][] = [
    ["University student ID", formatUniversityStudentId(result.universityStudentId)],
    ["Student profile ID", result.studentProfileId],
    ["Student user ID", result.studentUserId],
    ["Project title", formatProjectTitle(result)],
    ["Approved title ID", result.approvedTitleId ?? "Not assigned"],
    ["Group ID", result.groupId],
    ["Academic cycle ID", result.academicCycleId],
    ["Grade ID", result.gradeId],
    ["Defense record ID", result.defenseRecordId],
    ["Result version", result.version],
    ["Source grade version", result.sourceGradeVersion],
    ["Status", <ResultStatusBadge key="status" status={result.status} />],
  ];
  if (result.finalizedAt) fields.push(["Finalized on", formatResultTimestamp(result.finalizedAt)]);
  if (result.finalizedById) fields.push(["Finalized by", result.finalizedById]);

  return (
    <dl className="grid grid-cols-2 gap-3 border border-border-default bg-bg-main p-4 sm:grid-cols-3">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-text-secondary">{label}</dt>
          <dd className="font-medium wrap-anywhere text-text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
