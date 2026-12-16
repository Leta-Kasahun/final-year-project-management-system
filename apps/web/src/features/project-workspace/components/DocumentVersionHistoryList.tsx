"use client";

import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { workspaceService } from "../services";
import type { DocumentVersionItem } from "../types";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

async function openOrDownload(versionId: string, download: boolean) {
  const blob = await workspaceService.fetchVersionFileBlob(versionId, download);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  if (download) a.download = "document.pdf";
  else a.target = "_blank";
  a.click();
  URL.revokeObjectURL(url);
}

interface DocumentVersionHistoryListProps {
  versions: DocumentVersionItem[];
}

export function DocumentVersionHistoryList({ versions }: DocumentVersionHistoryListProps) {
  if (versions.length === 0) {
    return <p className="border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B]">No versions uploaded yet.</p>;
  }
  return (
    <div className="border border-[#E2E8F0] bg-white">
      <Table>
        <TableHeader>
          <TableRow className="border-b border-[#E2E8F0] bg-[#F2F2F2]">
            <TableHead className="text-xs font-semibold text-[#334155]">Version</TableHead>
            <TableHead className="text-xs font-semibold text-[#334155]">Uploaded By</TableHead>
            <TableHead className="text-xs font-semibold text-[#334155]">Date</TableHead>
            <TableHead className="text-xs font-semibold text-[#334155]">Size</TableHead>
            <TableHead className="text-xs font-semibold text-[#334155]">Note</TableHead>
            <TableHead className="text-xs font-semibold text-[#334155]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {versions.map((v) => (
            <TableRow key={v.id} className="border-b border-[#E2E8F0] last:border-0">
              <TableCell className="text-sm font-medium text-[#0F172A]">v{v.versionNumber}</TableCell>
              <TableCell className="text-sm text-[#334155]">{v.uploadedBy.firstName} {v.uploadedBy.lastName}</TableCell>
              <TableCell className="text-sm text-[#334155]">{formatDate(v.uploadedAt)}</TableCell>
              <TableCell className="text-sm text-[#334155]">{formatFileSize(v.fileSizeBytes)}</TableCell>
              <TableCell className="max-w-[200px] truncate text-sm text-[#64748B]">{v.note ?? "—"}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" className="h-7 rounded-none border-[#E2E8F0] px-2 text-xs" onClick={() => void openOrDownload(v.id, false)}>
                    <Eye className="mr-1 size-3" />View
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 rounded-none border-[#E2E8F0] px-2 text-xs" onClick={() => void openOrDownload(v.id, true)}>
                    <Download className="mr-1 size-3" />Download
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
