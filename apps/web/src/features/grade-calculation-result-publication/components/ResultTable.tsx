"use client";

import { useRef } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SearchHighlight } from "@/shared/components";
import { GRADING_COMPONENTS, GRADING_LIMITS } from "../constants/grading.constants";
import type { ResultRecord } from "../types/result.types";
import { formatMark, formatProjectTitle, getGradeBreakdown } from "../utils/result-display";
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
        render={<Button variant="outline" size="icon-sm" aria-label={`Actions for ${record.studentName}`} />}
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

export function ResultTable({ records, search, role, open }: {
  records: ResultRecord[];
  search: string;
  role: ResultWorkspaceRole;
  open: OpenResult;
}) {
  return (
    <Table
      className="min-w-[55rem]"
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
          <TableHead scope="col">Group / Cycle</TableHead>
          <TableHead scope="col">Project</TableHead>
          {GRADING_COMPONENTS.map(({ key, label }) => (
            <TableHead key={key} scope="col">{label}</TableHead>
          ))}
          <TableHead scope="col">Total</TableHead>
          <TableHead scope="col">Status</TableHead>
          <TableHead scope="col">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {records.map((record) => {
          const marks = getGradeBreakdown(record);
          const incomplete = GRADING_COMPONENTS.some(({ key }) => marks[key] === null);
          return (
            <TableRow key={record.id}>
              <th scope="row" className="max-w-48 px-2 py-3 pl-4 text-left wrap-anywhere">
                <button
                  type="button"
                  className="text-left font-semibold text-accent underline-offset-3 hover:underline focus-visible:outline-2"
                  onClick={(event) => open(record.id, "details", event.currentTarget)}
                >
                  <SearchHighlight text={record.studentName} query={search} />
                </button>
                <div className="text-sm font-normal text-text-secondary">
                  <SearchHighlight
                    text={record.universityStudentId}
                    query={search}
                    fallback="No university ID"
                  />
                </div>
              </th>
              <TableCell className="max-w-36 whitespace-normal wrap-anywhere">
                {record.groupId}
                <div className="text-sm text-text-secondary">{record.academicCycleId}</div>
              </TableCell>
              <TableCell className="max-w-48 whitespace-normal wrap-anywhere">
                <div>{formatProjectTitle(record)}</div>
                <div className="text-xs text-text-secondary">
                  Grade {record.gradeId} · Defense {record.defenseRecordId}
                </div>
              </TableCell>
              {GRADING_COMPONENTS.map(({ key, max }) => (
                <TableCell key={key} className="tabular-nums">{formatMark(marks[key], max)}</TableCell>
              ))}
              <TableCell className="font-medium tabular-nums">
                {incomplete ? "Incomplete" : marks.total === null ? "Pending" : formatMark(marks.total, GRADING_LIMITS.TOTAL_MAX)}
              </TableCell>
              <TableCell><ResultStatusBadge status={record.status} /></TableCell>
              <TableCell><ResultActions record={record} role={role} open={open} /></TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
