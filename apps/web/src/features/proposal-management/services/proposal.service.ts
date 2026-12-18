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

const PROPOSAL_PATHS = {
  prerequisites: API_ENDPOINTS.PROPOSALS?.PREREQUISITES ?? "/proposals/prerequisites",
  base: API_ENDPOINTS.PROPOSALS?.BASE ?? "/proposals",
  byId: (id: string) => API_ENDPOINTS.PROPOSALS?.BY_ID?.(id) ?? `/proposals/${id}`,
  document: (id: string) =>
    API_ENDPOINTS.PROPOSALS?.DOCUMENT?.(id) ?? `/proposals/${id}/document`,
  submitDraft: (id: string) =>
    API_ENDPOINTS.PROPOSALS?.SUBMIT_DRAFT?.(id) ?? `/proposals/${id}/submit`,
  versions: (id: string) =>
    API_ENDPOINTS.PROPOSALS?.VERSIONS?.(id) ?? `/proposals/${id}/versions`,
  versionFile: (versionId: string) =>
    API_ENDPOINTS.PROPOSALS?.VERSION_FILE?.(versionId) ??
    `/proposals/versions/${versionId}/file`,
  reviews: (id: string) =>
    API_ENDPOINTS.PROPOSALS?.REVIEWS?.(id) ?? `/proposals/${id}/reviews`,
  submitReview: (id: string) =>
    API_ENDPOINTS.PROPOSALS?.SUBMIT_REVIEW?.(id) ?? `/proposals/${id}/reviews`,
  history: (id: string) =>
    API_ENDPOINTS.PROPOSALS?.HISTORY?.(id) ?? `/proposals/${id}/history`,
} as const;

export const proposalService = {
  async getMyPrerequisites(): Promise<ProposalPrerequisiteResponse> {
    const response = await apiClient.get<ProposalPrerequisiteResponse>(
      PROPOSAL_PATHS.prerequisites,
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
      PROPOSAL_PATHS.base,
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
      PROPOSAL_PATHS.document(proposalId),
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return response.data;
  },

  async submitDraft(proposalId: string): Promise<ProposalResponse> {
    const response = await apiClient.post<ProposalResponse>(
      PROPOSAL_PATHS.submitDraft(proposalId),
    );
    return response.data;
  },

  async deleteProposal(proposalId: string): Promise<{ success: boolean }> {
    const response = await apiClient.delete<{ success: boolean }>(
      PROPOSAL_PATHS.byId(proposalId),
    );
    return response.data;
  },

  async listProposals(params?: ListProposalsParams): Promise<ProposalListResponse> {
    const response = await apiClient.get<ProposalListResponse>(
      PROPOSAL_PATHS.base,
      { params },
    );
    return response.data;
  },

  async getProposalById(id: string): Promise<ProposalResponse> {
    const response = await apiClient.get<ProposalResponse>(
      PROPOSAL_PATHS.byId(id),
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
      PROPOSAL_PATHS.versions(proposalId),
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
      PROPOSAL_PATHS.submitReview(proposalId),
      input,
    );
    return response.data;
  },

  async getProposalVersions(proposalId: string): Promise<ProposalVersionsResponse> {
    const response = await apiClient.get<ProposalVersionsResponse>(
      PROPOSAL_PATHS.versions(proposalId),
    );
    return response.data;
  },

  async getProposalReviews(proposalId: string): Promise<ProposalReviewsResponse> {
    const response = await apiClient.get<ProposalReviewsResponse>(
      PROPOSAL_PATHS.reviews(proposalId),
    );
    return response.data;
  },

  async getProposalHistory(proposalId: string): Promise<ProposalHistoryResponse> {
    const response = await apiClient.get<ProposalHistoryResponse>(
      PROPOSAL_PATHS.history(proposalId),
    );
    return response.data;
  },

  async fetchVersionFileBlob(versionId: string, download = false): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      PROPOSAL_PATHS.versionFile(versionId),
      {
        params: download ? { download: "true" } : undefined,
        responseType: "blob",
      },
    );
    return response.data;
  },
};
