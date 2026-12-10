"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "@/shared/utils";
import { provisioningService } from "../services";
import type { ListStudentsParams, ProvisionStudentPayload } from "../types";

export const PROVISIONED_STUDENTS_KEY = ["provisioning", "students"] as const;

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadBase64Workbook(base64: string, filename: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerBlobDownload(blob, filename);
}

export function useProvisionedStudents(params: ListStudentsParams) {
  return useQuery({
    queryKey: [...PROVISIONED_STUDENTS_KEY, params],
    queryFn: () => provisioningService.listStudents(params),
  });
}

export function useProvisionStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ProvisionStudentPayload) =>
      provisioningService.provisionStudent(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROVISIONED_STUDENTS_KEY });
      notify.success("Student provisioned successfully");
    },
  });
}

export function useBulkImportStudents() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => provisioningService.bulkImportStudents(file),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: PROVISIONED_STUDENTS_KEY });
      notify.success(
        `Import complete: ${data.createdCount} created, ${data.failedCount} failed`,
      );
    },
  });
}

export function useDownloadStudentTemplate() {
  return useMutation({
    mutationFn: () => provisioningService.downloadTemplate(),
    onSuccess: (blob) => {
      triggerBlobDownload(blob, "student-import-template.xlsx");
      notify.success("Template downloaded");
    },
    onError: (err) => {
      notify.error(err, "Failed to download template");
    },
  });
}
