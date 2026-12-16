import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse, PaginatedResponse } from "@/shared/types";
import type {
  AcademicCycleOption,
  AdvisorWorkloadItem,
  DepartmentOverview,
  GroupProgressItem,
  PaginatedReportingFilters,
  ReportingFilters,
  ReportingPage,
  ReportExportFormat,
  ReportExportType,
  StudentPerformanceItem,
  SubmissionApprovalStats,
} from "../types/reporting.types";

function toParams(filters: ReportingFilters) {
  return {
    ...(filters.academicCycleId
      ? { academicCycleId: filters.academicCycleId }
      : {}),
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  };
}

function toPagedParams(filters: PaginatedReportingFilters) {
  return { ...toParams(filters), page: filters.page, limit: filters.limit };
}

export const reportingService = {
  async listAcademicCycles(): Promise<readonly AcademicCycleOption[]> {
    const response = await apiClient.get<ApiResponse<AcademicCycleOption[]>>(
      API_ENDPOINTS.REPORTING.ACADEMIC_CYCLES,
    );
    if (!response.data.data) throw new Error("Missing academic cycle data");
    return response.data.data;
  },

  async getDepartmentOverview(
    filters: ReportingFilters,
  ): Promise<DepartmentOverview> {
    const response = await apiClient.get<ApiResponse<DepartmentOverview>>(
      API_ENDPOINTS.REPORTING.DEPARTMENT_OVERVIEW,
      { params: toParams(filters) },
    );
    if (!response.data.data) throw new Error("Missing department report data");
    return response.data.data;
  },

  async getGroupProgress(
    filters: PaginatedReportingFilters,
  ): Promise<ReportingPage<GroupProgressItem>> {
    const response = await apiClient.get<
      PaginatedResponse<GroupProgressItem>
    >(API_ENDPOINTS.REPORTING.GROUP_PROGRESS, {
      params: toPagedParams(filters),
    });
    return { data: response.data.data, pagination: response.data.pagination };
  },

  async getStudentPerformance(
    filters: PaginatedReportingFilters,
  ): Promise<ReportingPage<StudentPerformanceItem>> {
    const response = await apiClient.get<
      PaginatedResponse<StudentPerformanceItem>
    >(API_ENDPOINTS.REPORTING.STUDENT_PERFORMANCE, {
      params: toPagedParams(filters),
    });
    return { data: response.data.data, pagination: response.data.pagination };
  },

  async getAdvisorWorkload(
    filters: Omit<PaginatedReportingFilters, "from" | "to">,
  ): Promise<ReportingPage<AdvisorWorkloadItem>> {
    const response = await apiClient.get<
      PaginatedResponse<AdvisorWorkloadItem>
    >(API_ENDPOINTS.REPORTING.ADVISOR_WORKLOAD, {
      params: toPagedParams(filters),
    });
    return { data: response.data.data, pagination: response.data.pagination };
  },

  async getSubmissionApprovalStats(
    filters: ReportingFilters,
  ): Promise<SubmissionApprovalStats> {
    const response = await apiClient.get<ApiResponse<SubmissionApprovalStats>>(
      API_ENDPOINTS.REPORTING.SUBMISSIONS_AND_APPROVALS,
      { params: toParams(filters) },
    );
    if (!response.data.data) throw new Error("Missing submission report data");
    return response.data.data;
  },

  async exportReport(
    report: ReportExportType,
    format: ReportExportFormat,
    filters: ReportingFilters,
  ): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      API_ENDPOINTS.REPORTING.EXPORT(report),
      { params: { ...toParams(filters), format }, responseType: "blob" },
    );
    return response.data;
  },
};
