import { apiClient } from '@/lib/apiClient';
import type {
  AdvisorEvaluationDetailDto,
  AdvisorEvaluationStatus,
  PaginatedAdvisorEvaluationHistory,
  PaginatedAdvisorEvaluations,
  SaveAdvisorEvaluationDraftInput,
} from '../types/advisor-evaluation.types';

const BASE = '/results/advisor-evaluations';

export const advisorEvaluationService = {
  async list(params?: {
    academicCycleId?: string;
    status?: AdvisorEvaluationStatus;
    groupId?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedAdvisorEvaluations> {
    const res = await apiClient.get<{ success: true; data: PaginatedAdvisorEvaluations }>(
      BASE,
      { params },
    );
    return res.data.data;
  },

  async getByGroup(groupId: string): Promise<AdvisorEvaluationDetailDto> {
    const res = await apiClient.get<{ success: true; data: AdvisorEvaluationDetailDto }>(
      `${BASE}/${groupId}`,
    );
    return res.data.data;
  },

  async saveDraft(
    groupId: string,
    input: SaveAdvisorEvaluationDraftInput,
  ): Promise<AdvisorEvaluationDetailDto> {
    const res = await apiClient.put<{ success: true; data: AdvisorEvaluationDetailDto }>(
      `${BASE}/${groupId}`,
      input,
    );
    return res.data.data;
  },

  async submit(groupId: string, expectedVersion: number): Promise<AdvisorEvaluationDetailDto> {
    const res = await apiClient.post<{ success: true; data: AdvisorEvaluationDetailDto }>(
      `${BASE}/${groupId}/submit`,
      { expectedVersion },
    );
    return res.data.data;
  },

  async approve(groupId: string, expectedVersion: number): Promise<AdvisorEvaluationDetailDto> {
    const res = await apiClient.post<{ success: true; data: AdvisorEvaluationDetailDto }>(
      `${BASE}/${groupId}/approve`,
      { expectedVersion },
    );
    return res.data.data;
  },

  async returnForCorrection(
    groupId: string,
    expectedVersion: number,
    reason: string,
  ): Promise<AdvisorEvaluationDetailDto> {
    const res = await apiClient.post<{ success: true; data: AdvisorEvaluationDetailDto }>(
      `${BASE}/${groupId}/return`,
      { expectedVersion, reason },
    );
    return res.data.data;
  },

  async getHistory(
    groupId: string,
    page = 1,
    limit = 20,
  ): Promise<PaginatedAdvisorEvaluationHistory> {
    const res = await apiClient.get<{
      success: true;
      data: PaginatedAdvisorEvaluationHistory;
    }>(`${BASE}/${groupId}/history`, { params: { page, limit } });
    return res.data.data;
  },
};
