import { API_ENDPOINTS } from "@/constants/endpoints";
import { apiClient } from "@/lib/apiClient";
import type {
  AppealAdvisorCriterion,
  AppealComponentDecisionType,
  AppealComponentType,
  AppealDetailDto,
  AppealOverallRecommendation,
  AppealUserOption,
  EligibleResultDto,
  ListAppealsParams,
  PaginatedAppeals,
} from "../types/appeal.types";

function cleanParams(params: ListAppealsParams = {}) {
  const out: Record<string, string | number> = {};
  if (params.page) out.page = params.page;
  if (params.limit) out.limit = params.limit;
  if (params.status) out.status = params.status;
  if (params.componentType) out.componentType = params.componentType;
  if (params.correctionStatus) out.correctionStatus = params.correctionStatus;
  if (params.search?.trim()) out.search = params.search.trim();
  return out;
}

export const appealService = {
  async listEligibleResults(): Promise<EligibleResultDto[]> {
    const res = await apiClient.get<{ data: EligibleResultDto[] }>(
      API_ENDPOINTS.APPEALS.ELIGIBLE_RESULTS,
    );
    return res.data.data;
  },

  async listMyAppeals(params?: ListAppealsParams): Promise<PaginatedAppeals> {
    const res = await apiClient.get<{ data: PaginatedAppeals }>(
      API_ENDPOINTS.APPEALS.MY,
      { params: cleanParams(params) },
    );
    return res.data.data;
  },

  async listDepartmentAppeals(params?: ListAppealsParams): Promise<PaginatedAppeals> {
    const res = await apiClient.get<{ data: PaginatedAppeals }>(
      API_ENDPOINTS.APPEALS.DEPARTMENT,
      { params: cleanParams(params) },
    );
    return res.data.data;
  },

  async listAssignedAppeals(params?: ListAppealsParams): Promise<PaginatedAppeals> {
    const res = await apiClient.get<{ data: PaginatedAppeals }>(
      API_ENDPOINTS.APPEALS.ASSIGNED,
      { params: cleanParams(params) },
    );
    return res.data.data;
  },

  async listAdvisorDisputes(params?: ListAppealsParams): Promise<PaginatedAppeals> {
    const res = await apiClient.get<{ data: PaginatedAppeals }>(
      API_ENDPOINTS.APPEALS.ADVISOR_DISPUTES,
      { params: cleanParams(params) },
    );
    return res.data.data;
  },

  async listCommittees(): Promise<AppealUserOption[]> {
    const res = await apiClient.get<{ data: AppealUserOption[] }>(
      API_ENDPOINTS.APPEALS.COMMITTEES,
    );
    return res.data.data;
  },

  async listIndependentReviewers(): Promise<AppealUserOption[]> {
    const res = await apiClient.get<{ data: AppealUserOption[] }>(
      API_ENDPOINTS.APPEALS.REVIEWERS,
    );
    return res.data.data;
  },

  async getDetail(appealId: string): Promise<AppealDetailDto> {
    const res = await apiClient.get<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.BY_ID(appealId),
    );
    return res.data.data;
  },

  async submitAppeal(input: {
    finalResultId: string;
    components: Array<{
      componentType: AppealComponentType;
      explanation: string;
      advisorCriteria?: AppealAdvisorCriterion[];
    }>;
    confirmAccuracy: true;
  }): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.BASE,
      input,
    );
    return res.data.data;
  },

  async uploadDocuments(appealId: string, files: File[]): Promise<AppealDetailDto> {
    const formData = new FormData();
    for (const file of files) {
      formData.append("files", file);
    }
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.DOCUMENTS(appealId),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data;
  },

  async downloadDocument(appealId: string, documentId: string, filename: string) {
    const res = await apiClient.get<Blob>(
      API_ENDPOINTS.APPEALS.DOCUMENT_FILE(appealId, documentId),
      { responseType: "blob" },
    );
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async submitInfoResponse(appealId: string, response: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.INFO_RESPONSE(appealId),
      { response },
    );
    return res.data.data;
  },

  async requestInfo(appealId: string, message: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.REQUEST_INFO(appealId),
      { message },
    );
    return res.data.data;
  },

  async assignCommittee(
    appealId: string,
    committeeUserId: string,
    reason?: string,
  ): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.ASSIGN_COMMITTEE(appealId),
      { committeeUserId, reason },
    );
    return res.data.data;
  },

  async requestRereview(appealId: string, reason: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.REQUEST_REREVIEW(appealId),
      { reason },
    );
    return res.data.data;
  },

  async assignIndependentReviewer(
    appealId: string,
    reviewerUserId: string,
    reason: string,
  ): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.ASSIGN_INDEPENDENT_REVIEWER(appealId),
      { reviewerUserId, reason },
    );
    return res.data.data;
  },

  async saveInternalNotes(appealId: string, notes: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.INTERNAL_NOTES(appealId),
      { notes },
    );
    return res.data.data;
  },

  async submitAdvisorClarification(
    appealId: string,
    clarification: string,
  ): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.ADVISOR_CLARIFICATION(appealId),
      { clarification },
    );
    return res.data.data;
  },

  async submitReview(
    appealId: string,
    input: {
      overallRecommendation: AppealOverallRecommendation;
      overallSummary: string;
      studentVisibleSummary?: string;
      components: Array<{
        appealComponentId: string;
        finding: string;
        recommendation: AppealComponentDecisionType;
        recommendedMark?: number;
        internalNotes?: string;
      }>;
    },
  ): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.REVIEWS(appealId),
      input,
    );
    return res.data.data;
  },

  async recordComponentDecisions(
    appealId: string,
    decisions: Array<{
      appealComponentId: string;
      decision: AppealComponentDecisionType;
      reason: string;
      revisedMark?: number;
    }>,
  ): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.COMPONENT_DECISIONS(appealId),
      { decisions },
    );
    return res.data.data;
  },

  async finalizeDecision(appealId: string, explanation: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.FINALIZE_DECISION(appealId),
      { explanation },
    );
    return res.data.data;
  },

  async retryCorrection(appealId: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.RETRY_CORRECTION(appealId),
      {},
    );
    return res.data.data;
  },

  async closeAppeal(appealId: string, reason?: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.CLOSE(appealId),
      { reason },
    );
    return res.data.data;
  },

  async reopenAppeal(appealId: string, reason: string): Promise<AppealDetailDto> {
    const res = await apiClient.post<{ data: AppealDetailDto }>(
      API_ENDPOINTS.APPEALS.REOPEN(appealId),
      { reason },
    );
    return res.data.data;
  },
};
