"use client";

import { useRef } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SearchHighlight } from "@/shared/components";
import { GRADING_COMPONENTS, GRADING_LIMITS } from "../constants/grading.constants";
import type { ResultRecord } from "../types/result.types";
import { formatProjectTitle, getGradeBreakdown } from "../utils/result-display";
import { canEditDraft, canPublishResults, type ResultWorkspaceRole } from "../utils/result-permissions";
import { ResultStatusBadge } from "./ResultStatusBadge";

export type ResultView = "details" | "validate" | "edit" | "history" | "publish";
type OpenResult = (id: string, view: ResultView, trigger: HTMLElement | null) => void;

function ResultActions({ record, role, open }: {
  record: ResultRecord;
  role: ResultWorkspaceRole;
  open: OpenResult;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={trigger}
        render={<Button variant="outline" size="icon-sm" className="rounded-none" aria-label={`Actions for ${record.studentName}`} />}
      >
        <Ellipsis aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 rounded-none">
        <DropdownMenuItem onClick={() => open(record.id, "details", trigger.current)}>View details</DropdownMenuItem>
        <DropdownMenuItem onClick={() => open(record.id, "validate", trigger.current)}>Validate result</DropdownMenuItem>
        {canEditDraft(role, record) && (
          <DropdownMenuItem onClick={() => open(record.id, "edit", trigger.current)}>Edit individual mark</DropdownMenuItem>
        )}
        {canPublishResults(role, record) && (
          <DropdownMenuItem onClick={() => open(record.id, "publish", trigger.current)}>Publish result</DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => open(record.id, "history", trigger.current)}>View history</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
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
        <TableHeader className="bg-bg-main">
          <TableRow>
            <TableHead scope="col" className="pl-4">Student</TableHead>
            <TableHead scope="col">{showCycle ? "Project & Cycle" : "Project"}</TableHead>
            {GRADING_COMPONENTS.map(({ key, label, max }) => (
              <TableHead key={key} scope="col" className="w-24 text-right align-bottom">
                <div className="leading-tight">{label}</div>
                <div className="text-xs font-normal text-text-secondary">/{max}</div>
              </TableHead>
            ))}
            <TableHead scope="col" className="w-24 text-right align-bottom">
              <div className="leading-tight">Total</div>
              <div className="text-xs font-normal text-text-secondary">/{GRADING_LIMITS.TOTAL_MAX}</div>
            </TableHead>
            <TableHead scope="col" className="pl-4">Status</TableHead>
            <TableHead scope="col" className="w-16 pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => {
            const marks = getGradeBreakdown(record);
            const incomplete = GRADING_COMPONENTS.some(({ key }) => marks[key] === null);
            const cycleName = cycleNames?.[record.academicCycleId];
            const projectTitle = formatProjectTitle(record);

            return (
              <TableRow key={record.id}>
                <th scope="row" className="max-w-48 px-2 py-3 pl-4 text-left wrap-anywhere">
                  <button
                    type="button"
                    className="cursor-pointer text-left font-semibold text-accent underline-offset-3 hover:underline focus-visible:outline-2"
                    onClick={(event) => open(record.id, "details", event.currentTarget)}
                  >
                    <SearchHighlight text={record.studentName} query={search} />
                  </button>
                  <div className="text-xs font-normal text-text-secondary">
                    <SearchHighlight
                      text={record.universityStudentId}
                      query={search}
                      fallback="No university ID"
                    />
                  </div>
                </th>
                <TableCell className="max-w-64 whitespace-normal">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          className="line-clamp-1 cursor-pointer text-left font-medium text-text-primary underline-offset-3 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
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
                <TableCell className="pr-4 text-right"><ResultActions record={record} role={role} open={open} /></TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TooltipProvider>
  );
}
