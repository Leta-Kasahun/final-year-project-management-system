import { API_ENDPOINTS } from "@/constants/endpoints";
import { apiClient } from "@/lib/apiClient";
import type {
  AcademicCycleResolutionSummary,
  FinalizationReadiness,
  FinalizeResultPayload,
  IndividualMarkPayload,
  IngestResultsPayload,
  PublishBatchPayload,
  PublishBatchSummary,
  PublishResultPayload,
  ResultFilters,
  ResultHistoryEntry,
  ResultIngestionSummary,
  ResultPage,
  ResultPaginationParams,
  ResultRecord,
  ResultResponse,
  StudentPublishedResultRecord,
} from "../types/result.types";

const endpoints = API_ENDPOINTS.RESULTS;

export const resultService = {
  async getResults(params: ResultFilters, signal: AbortSignal) {
    const { data } = await apiClient.get<ResultResponse<ResultPage<ResultRecord>>>(
      endpoints.BASE, { params, signal },
    );
    return data.data;
  },

  async getCycles(academicCycleId: string | undefined, signal: AbortSignal) {
    const { data } = await apiClient.get<ResultResponse<AcademicCycleResolutionSummary>>(
      endpoints.CYCLES,
      {
        params: academicCycleId ? { academicCycleId } : {},
        signal,
      },
    );
    return data.data;
  },

  async getMyPublishedResults(params: ResultPaginationParams, signal: AbortSignal) {
    const { data } = await apiClient.get<ResultResponse<ResultPage<StudentPublishedResultRecord>>>(
      endpoints.ME, { params, signal },
    );
    return data.data;
  },

  async ingestResults(payload: IngestResultsPayload = {}) {
    const { data } = await apiClient.post<ResultResponse<ResultIngestionSummary>>(
      endpoints.INGEST, payload,
    );
    return data.data;
  },

  async getResultById(resultId: string, signal?: AbortSignal) {
    const { data } = await apiClient.get<ResultResponse<ResultRecord>>(
      endpoints.BY_ID(resultId), signal ? { signal } : {},
    );
    return data.data;
  },

  async validateResult(resultId: string) {
    const { data } = await apiClient.post<ResultResponse<FinalizationReadiness>>(
      endpoints.VALIDATE(resultId),
    );
    return data.data;
  },

  async updateIndividualMark(resultId: string, payload: IndividualMarkPayload) {
    const { data } = await apiClient.patch<ResultResponse<ResultRecord>>(
      endpoints.INDIVIDUAL_MARK(resultId), payload,
    );
    return data.data;
  },

  async finalizeResult(resultId: string, payload: FinalizeResultPayload) {
    const { data } = await apiClient.post<ResultResponse<ResultRecord>>(
      endpoints.FINALIZE(resultId), payload,
    );
    return data.data;
  },

  async publishResult(resultId: string, payload: PublishResultPayload) {
    const { data } = await apiClient.post<ResultResponse<ResultRecord>>(
      endpoints.PUBLISH(resultId), payload,
    );
    return data.data;
  },

  async publishBatch(payload: PublishBatchPayload) {
    const { data } = await apiClient.post<ResultResponse<PublishBatchSummary>>(
      endpoints.PUBLISH_BATCH, payload,
    );
    return data.data;
  },

  async getResultHistory(resultId: string, params: ResultPaginationParams, signal: AbortSignal) {
    const { data } = await apiClient.get<ResultResponse<ResultPage<ResultHistoryEntry>>>(
      endpoints.HISTORY(resultId), { params, signal },
    );
    return data.data;
  },
};
