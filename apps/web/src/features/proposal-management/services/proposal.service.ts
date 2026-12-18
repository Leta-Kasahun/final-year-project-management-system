import { apiClient } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/constants";
import type {
  ListProposalsParams,
  ProposalHistoryResponse,
  ProposalListResponse,
  ProposalPrerequisiteResponse,
  ProposalResponse,
  ProposalReviewResponse,
  ProposalReviewsResponse,
  ProposalVersionResponse,
  ProposalVersionsResponse,
  SubmitProposalInput,
  SubmitReviewInput,
} from "../types";

export const proposalService = {
  async getMyPrerequisites(): Promise<ProposalPrerequisiteResponse> {
    const response = await apiClient.get<ProposalPrerequisiteResponse>(
      API_ENDPOINTS.PROPOSALS.PREREQUISITES,
    );
    return response.data;
  },

  async submitProposal(input: SubmitProposalInput): Promise<ProposalResponse> {
    const formData = new FormData();
    formData.append("document", input.document);
    if (input.approvedTitleId) {
      formData.append("approvedTitleId", input.approvedTitleId);
    }
    if (input.submitMode) {
      formData.append("submitMode", input.submitMode);
    }

    const response = await apiClient.post<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.BASE,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return response.data;
  },

  async updateProposalFile(
    proposalId: string,
    document: File,
  ): Promise<ProposalResponse> {
    const formData = new FormData();
    formData.append("document", document);

    const response = await apiClient.put<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.DOCUMENT(proposalId),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return response.data;
  },

  async submitDraft(proposalId: string): Promise<ProposalResponse> {
    const response = await apiClient.post<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.SUBMIT_DRAFT(proposalId),
    );
    return response.data;
  },

  async deleteProposal(proposalId: string): Promise<{ success: boolean }> {
    const response = await apiClient.delete<{ success: boolean }>(
      API_ENDPOINTS.PROPOSALS.BY_ID(proposalId),
    );
    return response.data;
  },

  async listProposals(params?: ListProposalsParams): Promise<ProposalListResponse> {
    const response = await apiClient.get<ProposalListResponse>(
      API_ENDPOINTS.PROPOSALS.BASE,
      { params },
    );
    return response.data;
  },

  async getProposalById(id: string): Promise<ProposalResponse> {
    const response = await apiClient.get<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.BY_ID(id),
    );
    return response.data;
  },

  async submitRevision(
    proposalId: string,
    document: File,
  ): Promise<ProposalVersionResponse> {
    const formData = new FormData();
    formData.append("document", document);

    const response = await apiClient.post<ProposalVersionResponse>(
      API_ENDPOINTS.PROPOSALS.VERSIONS(proposalId),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return response.data;
  },

  async submitReview(
    proposalId: string,
    input: SubmitReviewInput,
  ): Promise<ProposalReviewResponse> {
    const response = await apiClient.post<ProposalReviewResponse>(
      API_ENDPOINTS.PROPOSALS.SUBMIT_REVIEW(proposalId),
      input,
    );
    return response.data;
  },

  async getProposalVersions(proposalId: string): Promise<ProposalVersionsResponse> {
    const response = await apiClient.get<ProposalVersionsResponse>(
      API_ENDPOINTS.PROPOSALS.VERSIONS(proposalId),
    );
    return response.data;
  },

  async getProposalReviews(proposalId: string): Promise<ProposalReviewsResponse> {
    const response = await apiClient.get<ProposalReviewsResponse>(
      API_ENDPOINTS.PROPOSALS.REVIEWS(proposalId),
    );
    return response.data;
  },

  async getProposalHistory(proposalId: string): Promise<ProposalHistoryResponse> {
    const response = await apiClient.get<ProposalHistoryResponse>(
      API_ENDPOINTS.PROPOSALS.HISTORY(proposalId),
    );
    return response.data;
  },

  async fetchVersionFileBlob(versionId: string, download = false): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      API_ENDPOINTS.PROPOSALS.VERSION_FILE(versionId),
      {
        params: download ? { download: "true" } : undefined,
        responseType: "blob",
      },
    );
    return response.data;
  },
};
