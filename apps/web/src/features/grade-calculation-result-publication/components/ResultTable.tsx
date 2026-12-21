"use client";

import { ClipboardCheck, Eye, History, Send } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RowActionMenu, SearchHighlight, type RowActionItem } from "@/shared/components";
import { GRADING_COMPONENTS, GRADING_LIMITS } from "../constants/grading.constants";
import type { ResultRecord } from "../types/result.types";
import { formatProjectTitle, getGradeBreakdown } from "../utils/result-display";
import { canPublishResults, type ResultWorkspaceRole } from "../utils/result-permissions";
import { ResultStatusBadge } from "./ResultStatusBadge";

export type ResultView = "details" | "validate" | "edit" | "history" | "publish";
type OpenResult = (id: string, view: ResultView, trigger: HTMLElement | null) => void;

const SHORT_COMPONENT_LABELS: Record<(typeof GRADING_COMPONENTS)[number]["key"], string> = {
  documentation: "Doc",
  implementation: "Impl",
  proposal: "Prop",
  individual: "Indiv",
};

function buildResultActions(
  record: ResultRecord,
  role: ResultWorkspaceRole,
  open: OpenResult,
): RowActionItem[] {
  const items: RowActionItem[] = [
    {
      label: "View Details",
      icon: <Eye className="size-4" />,
      onClick: () => open(record.id, "details", null),
    },
    {
      label: "Validate Result",
      icon: <ClipboardCheck className="size-4" />,
      onClick: () => open(record.id, "validate", null),
    },
  ];

  if (canPublishResults(role, record)) {
    items.push({
      label: "Publish Result",
      icon: <Send className="size-4" />,
      onClick: () => open(record.id, "publish", null),
    });
  }

  items.push({
    label: "View History",
    icon: <History className="size-4" />,
    separatorBefore: true,
    onClick: () => open(record.id, "history", null),
  });

  return items;
}

export function ResultTable({ records, search, role, cycleNames, showCycle = true, open }: {
  records: ResultRecord[];
  search: string;
  role: ResultWorkspaceRole;
  cycleNames?: Record<string, string> | undefined;
  showCycle?: boolean | undefined;
  open: OpenResult;
}) {
  return (
    <TooltipProvider delay={200}>
      <Table
        className="min-w-[56rem]"
        aria-label="Grading results"
        containerProps={{
          role: "region",
          "aria-label": "Scrollable grading results table",
          tabIndex: 0,
          className: "focus-visible:outline-2 focus-visible:outline-ring",
        }}
      >
        <TableHeader>
          <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
            <TableHead scope="col" className="pl-4 font-semibold text-[#0F172A]">Student</TableHead>
            <TableHead scope="col" className="font-semibold text-[#0F172A]">{showCycle ? "Project & Cycle" : "Project"}</TableHead>
            {GRADING_COMPONENTS.map(({ key, label, max }) => (
              <TableHead
                key={key}
                scope="col"
                title={`${label} (out of ${max})`}
                className="w-24 whitespace-nowrap text-right font-semibold text-[#0F172A]"
              >
                {SHORT_COMPONENT_LABELS[key]} <span className="font-normal text-[#64748B]">/{max}</span>
              </TableHead>
            ))}
            <TableHead scope="col" className="w-24 whitespace-nowrap text-right font-semibold text-[#0F172A]">
              Total <span className="font-normal text-[#64748B]">/{GRADING_LIMITS.TOTAL_MAX}</span>
            </TableHead>
            <TableHead scope="col" className="pl-4 font-semibold text-[#0F172A]">Status</TableHead>
            <TableHead scope="col" className="w-16 pr-4 text-right font-semibold text-[#0F172A]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => {
            const marks = getGradeBreakdown(record);
            const incomplete = GRADING_COMPONENTS.some(({ key }) => marks[key] === null);
            const cycleName = cycleNames?.[record.academicCycleId];
            const projectTitle = formatProjectTitle(record);

            return (
              <TableRow key={record.id} className="border-[#E2E8F0] hover:bg-[#F0F9FF]">
                <TableCell className="min-w-[11rem] py-3 pl-4 whitespace-nowrap">
                  <button
                    type="button"
                    className="block cursor-pointer text-left text-sm font-medium text-[#0F172A] transition-colors hover:text-[#279FD8] focus-visible:outline-2"
                    onClick={(event) => open(record.id, "details", event.currentTarget)}
                  >
                    <SearchHighlight text={record.studentName} query={search} />
                  </button>
                  <div className="mt-0.5 text-xs tabular-nums text-[#64748B]">
                    <SearchHighlight
                      text={record.universityStudentId}
                      query={search}
                      fallback="No university ID"
                    />
                  </div>
                </TableCell>
                <TableCell className="min-w-[12rem] max-w-64 py-3 whitespace-normal">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          className="line-clamp-1 cursor-pointer text-left font-medium text-[#0F172A] transition-colors hover:text-[#279FD8] focus-visible:outline-2 focus-visible:outline-ring"
                          onClick={(event) => open(record.id, "details", event.currentTarget)}
                        />
                      }
                    >
                      <SearchHighlight text={projectTitle} query={search} />
                    </TooltipTrigger>
                    <TooltipContent className="rounded-none">{projectTitle}</TooltipContent>
                  </Tooltip>
                  {showCycle && cycleName && (
                    <div className="truncate text-xs text-text-secondary">{cycleName}</div>
                  )}
                </TableCell>
                {GRADING_COMPONENTS.map(({ key }) => (
                  <TableCell key={key} className="text-right tabular-nums">
                    {marks[key] === null ? "—" : marks[key]}
                  </TableCell>
                ))}
                <TableCell className="text-right font-semibold tabular-nums text-text-primary">
                  {incomplete ? "Incomplete" : marks.total === null ? "Pending" : marks.total}
                </TableCell>
                <TableCell className="pl-4"><ResultStatusBadge status={record.status} /></TableCell>
                <TableCell className="pr-4 text-right">
                  <RowActionMenu
                    ariaLabel={`Actions for ${record.studentName}`}
                    items={buildResultActions(record, role, open)}
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TooltipProvider>
  );
}
