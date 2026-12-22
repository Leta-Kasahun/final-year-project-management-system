import { DrawerKeyValueList, type DrawerKeyValueItem } from "@/shared/components";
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
  const primaryFields: DrawerKeyValueItem[] = [
    {
      label: "Student ID",
      value: formatUniversityStudentId(result.universityStudentId),
      mono: true,
    },
    { label: "Project title", value: formatProjectTitle(result) },
    { label: "Academic cycle", value: cycleName ?? result.academicCycleId },
    {
      label: "Status",
      value: <ResultStatusBadge key="status" status={result.status} />,
    },
    { label: "Result version", value: `v${result.version}` },
  ];
  if (result.finalizedAt) {
    primaryFields.push({
      label: "Finalized on",
      value: formatResultTimestamp(result.finalizedAt),
    });
  }
  if (result.publishedAt) {
    primaryFields.push({
      label: "Published on",
      value: formatResultTimestamp(result.publishedAt),
    });
  }

  const technicalFields: DrawerKeyValueItem[] = [
    { label: "Student profile ID", value: result.studentProfileId, mono: true },
    { label: "Student user ID", value: result.studentUserId, mono: true },
    {
      label: "Approved title ID",
      value: result.approvedTitleId ?? "Not assigned",
      mono: true,
    },
    { label: "Group ID", value: result.groupId, mono: true },
    { label: "Academic cycle ID", value: result.academicCycleId, mono: true },
    { label: "Grade ID", value: result.gradeId, mono: true },
    { label: "Defense record ID", value: result.defenseRecordId, mono: true },
    {
      label: "Source grade version",
      value: `v${result.sourceGradeVersion}`,
      mono: true,
    },
  ];
  if (result.finalizedById) {
    technicalFields.push({
      label: "Finalized by",
      value: result.finalizedById,
      mono: true,
    });
  }
  if (result.publishedById) {
    technicalFields.push({
      label: "Published by",
      value: result.publishedById,
      mono: true,
    });
  }

  return (
    <div className="divide-y divide-[#E2E8F0]">
      <DrawerKeyValueList items={primaryFields} />

      <details className="pt-2">
        <summary className="cursor-pointer py-2 text-xs font-medium text-[#64748B] hover:text-[#0F172A]">
          Technical reference IDs
        </summary>
        <DrawerKeyValueList items={technicalFields} className="mt-1" />
      </details>
    </div>
  );
}
