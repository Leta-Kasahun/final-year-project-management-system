"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { notify, triggerBlobDownload } from "@/shared/utils";
import { reportingService } from "../services/reporting.service";
import type {
  PaginatedReportingFilters,
  ReportExportFormat,
  ReportExportType,
  ReportingFilters,
} from "../types/reporting.types";

export const REPORTING_QUERY_KEY = ["reporting"] as const;

export function useAcademicCycles() {
  return useQuery({
    queryKey: [...REPORTING_QUERY_KEY, "academic-cycles"],
    queryFn: () => reportingService.listAcademicCycles(),
  });
}

export function useDepartmentOverview(filters: ReportingFilters) {
  return useQuery({
    queryKey: [...REPORTING_QUERY_KEY, "department-overview", filters],
    queryFn: () => reportingService.getDepartmentOverview(filters),
  });
}

export function useGroupProgress(filters: PaginatedReportingFilters) {
  return useQuery({
    queryKey: [...REPORTING_QUERY_KEY, "group-progress", filters],
    queryFn: () => reportingService.getGroupProgress(filters),
  });
}

export function useStudentPerformance(filters: PaginatedReportingFilters) {
  return useQuery({
    queryKey: [...REPORTING_QUERY_KEY, "student-performance", filters],
    queryFn: () => reportingService.getStudentPerformance(filters),
  });
}

export function useAdvisorWorkload(
  filters: Omit<PaginatedReportingFilters, "from" | "to">,
) {
  return useQuery({
    queryKey: [...REPORTING_QUERY_KEY, "advisor-workload", filters],
    queryFn: () => reportingService.getAdvisorWorkload(filters),
  });
}

export function useSubmissionApprovalStats(filters: ReportingFilters) {
  return useQuery({
    queryKey: [...REPORTING_QUERY_KEY, "submissions-and-approvals", filters],
    queryFn: () => reportingService.getSubmissionApprovalStats(filters),
  });
}

export function useReportExport() {
  return useMutation({
    mutationFn: (request: {
      report: ReportExportType;
      format: ReportExportFormat;
      filters: ReportingFilters;
    }) =>
      reportingService.exportReport(
        request.report,
        request.format,
        request.filters,
      ),
    onSuccess: (blob, request) => {
      const date = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(
        blob,
        `${request.report}-${date}.${request.format}`,
      );
      notify.success("Report downloaded");
    },
    onError: (error) => {
      notify.error(error, "Unable to export report");
    },
  });
}
