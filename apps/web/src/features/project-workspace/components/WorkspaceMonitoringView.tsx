"use client";

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAcademicGroups } from "@/features/academic-administration/hooks/use-academic";
import { DashboardSkeleton, ErrorAlert, TableToolbar } from "@/shared/components";
import { useGroupWorkspace } from "../hooks";
import type { DocumentStatus } from "../types";
import { DocumentStatusBadge } from "./DocumentStatusBadge";

function WorkspaceStatusRow({ groupId, groupName }: { groupId: string; groupName: string }) {
  const { data } = useGroupWorkspace(groupId);
  const srsDoc = data?.documents.find((d) => d.type === "SRS");
  const hasRepo = Boolean(data?.repositoryReference);
  return (
    <TableRow className="border-b border-[#E2E8F0] last:border-0">
      <TableCell className="text-sm font-medium text-[#0F172A]">{groupName}</TableCell>
      <TableCell>
        {srsDoc ? <DocumentStatusBadge status={srsDoc.status as DocumentStatus} /> : <span className="text-xs text-[#64748B]">Not Submitted</span>}
      </TableCell>
      <TableCell>
        {hasRepo ? <span className="border border-[#16A34A] px-2 py-0.5 text-xs text-[#16A34A]">Registered</span> : <span className="text-xs text-[#64748B]">Not Registered</span>}
      </TableCell>
      <TableCell className="text-xs text-[#64748B]">{srsDoc ? `${srsDoc.versions.length} version(s)` : "—"}</TableCell>
    </TableRow>
  );
}

export function WorkspaceMonitoringView() {
  const [search, setSearch] = useState("");
  const groupsQuery = useAcademicGroups();

  if (groupsQuery.isLoading) return <DashboardSkeleton />;
  if (groupsQuery.error) return <ErrorAlert error={groupsQuery.error} title="Unable to load groups" />;

  const groups = groupsQuery.data ?? [];
  const filtered = search ? groups.filter((g) => g.name.toLowerCase().includes(search.toLowerCase())) : groups;

  return (
    <div className="space-y-4">
      <div className="border border-[#E2E8F0] bg-white p-4">
        <h1 className="text-xl font-semibold text-[#3A5578]">Workspace Monitoring</h1>
        <p className="mt-1 text-sm text-[#64748B]">SRS document and repository status across all groups.</p>
      </div>
      <TableToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Search groups..." />
      <div className="border border-[#E2E8F0] bg-white">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-[#E2E8F0] bg-[#F2F2F2]">
              <TableHead className="text-xs font-semibold text-[#334155]">Group</TableHead>
              <TableHead className="text-xs font-semibold text-[#334155]">SRS Status</TableHead>
              <TableHead className="text-xs font-semibold text-[#334155]">Repository</TableHead>
              <TableHead className="text-xs font-semibold text-[#334155]">Versions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-[#64748B]">No groups found.</TableCell></TableRow>
            ) : (
              filtered.map((group) => <WorkspaceStatusRow key={group.id} groupId={group.id} groupName={group.name} />)
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
