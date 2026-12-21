"use client";

import { useRef } from "react";
import { ClipboardCheck, Eye, History, MoreVertical, Send } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SearchHighlight } from "@/shared/components";
import { GRADING_COMPONENTS, GRADING_LIMITS } from "../constants/grading.constants";
import type { ResultRecord } from "../types/result.types";
import { formatProjectTitle, getGradeBreakdown } from "../utils/result-display";
import { canPublishResults, type ResultWorkspaceRole } from "../utils/result-permissions";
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
        render={
          <button
            type="button"
            aria-label={`Actions for ${record.studentName}`}
            className="inline-flex size-8 cursor-pointer items-center justify-center text-[#334155] transition-colors hover:bg-[#EAF7FE] hover:text-[#0F172A]"
          >
            <MoreVertical className="size-4" aria-hidden="true" />
          </button>
        }
      />
      <DropdownMenuContent
        align="end"
        className="w-48 rounded-none border-[#E2E8F0] bg-white p-1 text-[#0F172A] shadow-md"
      >
        <DropdownMenuItem
          onClick={() => open(record.id, "details", trigger.current)}
          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
        >
          <Eye className="size-4 text-[#3A5578]" />
          <span>View Details</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => open(record.id, "validate", trigger.current)}
          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
        >
          <ClipboardCheck className="size-4 text-[#3A5578]" />
          <span>Validate Result</span>
        </DropdownMenuItem>
        {canPublishResults(role, record) && (
          <DropdownMenuItem
            onClick={() => open(record.id, "publish", trigger.current)}
            className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
          >
            <Send className="size-4 text-[#3A5578]" />
            <span>Publish Result</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator className="my-1 bg-[#E2E8F0]" />
        <DropdownMenuItem
          onClick={() => open(record.id, "history", trigger.current)}
          className="cursor-pointer gap-2 rounded-none px-3 py-2 text-sm text-[#0F172A]"
        >
          <History className="size-4 text-[#3A5578]" />
          <span>View History</span>
        </DropdownMenuItem>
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
        <TableHeader className="bg-[#EAF0F6]">
          <TableRow className="border-[#E2E8F0] hover:bg-[#EAF0F6]">
            <TableHead scope="col" className="pl-4 font-semibold text-[#0F172A]">Student</TableHead>
            <TableHead scope="col" className="font-semibold text-[#0F172A]">{showCycle ? "Project & Cycle" : "Project"}</TableHead>
            {GRADING_COMPONENTS.map(({ key, label, max }) => (
              <TableHead key={key} scope="col" className="w-24 text-right align-bottom font-semibold text-[#0F172A]">
                <div className="leading-tight">{label}</div>
                <div className="text-xs font-normal text-text-secondary">/{max}</div>
              </TableHead>
            ))}
            <TableHead scope="col" className="w-24 text-right align-bottom font-semibold text-[#0F172A]">
              <div className="leading-tight">Total</div>
              <div className="text-xs font-normal text-text-secondary">/{GRADING_LIMITS.TOTAL_MAX}</div>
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
