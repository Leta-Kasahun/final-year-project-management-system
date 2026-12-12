import { apiClient } from "@/lib/apiClient";
import { API_ENDPOINTS } from "@/constants";
import type {
  ListProposalsParams,
  ProposalListResponse,
  ProposalResponse,
  ProposalReviewsResponse,
  ProposalVersionsResponse,
  SubmitProposalInput,
  SubmitReviewInput,
} from "../types";

export const proposalService = {
  async submitProposal(input: SubmitProposalInput): Promise<ProposalResponse> {
    const formData = new FormData();
    formData.append("document", input.document);
    if (input.approvedTitleId) {
      formData.append("approvedTitleId", input.approvedTitleId);
    }

    const response = await apiClient.post<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.BASE,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  async listProposals(params?: ListProposalsParams): Promise<ProposalListResponse> {
    const response = await apiClient.get<ProposalListResponse>(
      API_ENDPOINTS.PROPOSALS.BASE,
      { params }
    );
    return response.data;
  },

  async getProposalById(id: string): Promise<ProposalResponse> {
    const response = await apiClient.get<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.BY_ID(id)
    );
    return response.data;
  },

  async submitRevision(proposalId: string, document: File): Promise<ProposalResponse> {
    const formData = new FormData();
    formData.append("document", document);

    const response = await apiClient.post<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.VERSIONS(proposalId),
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  async submitReview(proposalId: string, input: SubmitReviewInput): Promise<ProposalResponse> {
    const response = await apiClient.post<ProposalResponse>(
      API_ENDPOINTS.PROPOSALS.SUBMIT_REVIEW(proposalId),
      input
    );
    return response.data;
  },

  async getProposalVersions(proposalId: string): Promise<ProposalVersionsResponse> {
    const response = await apiClient.get<ProposalVersionsResponse>(
      API_ENDPOINTS.PROPOSALS.VERSIONS(proposalId)
    );
    return response.data;
  },

  async getProposalReviews(proposalId: string): Promise<ProposalReviewsResponse> {
    const response = await apiClient.get<ProposalReviewsResponse>(
      API_ENDPOINTS.PROPOSALS.REVIEWS(proposalId)
    );
    return response.data;
  },
};
