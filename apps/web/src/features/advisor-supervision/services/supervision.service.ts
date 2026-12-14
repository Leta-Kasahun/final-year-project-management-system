import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib/apiClient";
import type {
  AdvisorOverviewResponse,
  CreateFeedbackPayload,
  CreateReportPayload,
  DepartmentOverviewParams,
  DepartmentOverviewResponse,
  FeedbackListParams,
  FeedbackListResponse,
  FeedbackResponse,
  GroupDetailResponse,
  ListReportsParams,
  ReportDetailResponse,
  ReportListResponse,
  SaveEvaluationsPayload,
  SupervisionConfigResponse,
  UpdateReportPayload,
} from "../types";

export const supervisionService = {
  async getConfig(): Promise<SupervisionConfigResponse> {
    const response = await apiClient.get<SupervisionConfigResponse>(
      API_ENDPOINTS.SUPERVISION.CONFIG,
    );
    return response.data;
  },

  async getAdvisorOverview(): Promise<AdvisorOverviewResponse> {
    const response = await apiClient.get<AdvisorOverviewResponse>(
      API_ENDPOINTS.SUPERVISION.OVERVIEW,
    );
    return response.data;
  },

  async getDepartmentOverview(
    params?: DepartmentOverviewParams,
  ): Promise<DepartmentOverviewResponse> {
    const response = await apiClient.get<DepartmentOverviewResponse>(
      API_ENDPOINTS.SUPERVISION.DEPARTMENT_OVERVIEW,
      { params },
    );
    return response.data;
  },

  async getGroupDetail(groupId: string): Promise<GroupDetailResponse> {
    const response = await apiClient.get<GroupDetailResponse>(
      API_ENDPOINTS.SUPERVISION.GROUP(groupId),
    );
    return response.data;
  },

  async listReports(
    params?: ListReportsParams,
  ): Promise<ReportListResponse> {
    const response = await apiClient.get<ReportListResponse>(
      API_ENDPOINTS.SUPERVISION.REPORTS,
      { params },
    );
    return response.data;
  },

  async getReport(reportId: string): Promise<ReportDetailResponse> {
    const response = await apiClient.get<ReportDetailResponse>(
      API_ENDPOINTS.SUPERVISION.REPORT(reportId),
    );
    return response.data;
  },

  async createReport(
    payload: CreateReportPayload,
  ): Promise<ReportDetailResponse> {
    const response = await apiClient.post<ReportDetailResponse>(
      API_ENDPOINTS.SUPERVISION.REPORTS,
      payload,
    );
    return response.data;
  },

  async updateReport(
    reportId: string,
    payload: UpdateReportPayload,
  ): Promise<ReportDetailResponse> {
    const response = await apiClient.patch<ReportDetailResponse>(
      API_ENDPOINTS.SUPERVISION.REPORT(reportId),
      payload,
    );
    return response.data;
  },

  async submitReport(reportId: string): Promise<ReportDetailResponse> {
    const response = await apiClient.post<ReportDetailResponse>(
      API_ENDPOINTS.SUPERVISION.SUBMIT(reportId),
    );
    return response.data;
  },

  async reviewReport(
    reportId: string,
    reviewComments: string,
  ): Promise<ReportDetailResponse> {
    const response = await apiClient.post<ReportDetailResponse>(
      API_ENDPOINTS.SUPERVISION.REVIEW(reportId),
      { reviewComments },
    );
    return response.data;
  },

  async saveEvaluations(
    reportId: string,
    payload: SaveEvaluationsPayload,
  ): Promise<ReportDetailResponse> {
    const response = await apiClient.put<ReportDetailResponse>(
      API_ENDPOINTS.SUPERVISION.EVALUATIONS(reportId),
      payload,
    );
    return response.data;
  },

  async listFeedback(
    params?: FeedbackListParams,
  ): Promise<FeedbackListResponse> {
    const response = await apiClient.get<FeedbackListResponse>(
      API_ENDPOINTS.SUPERVISION.FEEDBACK,
      { params },
    );
    return response.data;
  },

  async createFeedback(
    payload: CreateFeedbackPayload,
  ): Promise<FeedbackResponse> {
    const response = await apiClient.post<FeedbackResponse>(
      API_ENDPOINTS.SUPERVISION.FEEDBACK,
      payload,
    );
    return response.data;
  },
};
