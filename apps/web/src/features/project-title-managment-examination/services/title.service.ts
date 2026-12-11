import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse, PaginatedResponse } from "@/shared/types";
import type {
  ApprovedGroupTitleResponse,
  GroupTitleMonitoringItem,
  ListTitleRoundsParams,
  MyGroupTitlesResponse,
  SaveTitleDraftPayload,
  SubmitTitleDecisionPayload,
  TitleMonitoringParams,
  TitleRoundDetailResponse,
  TitleRoundItem,
} from "../types";

export const titleService = {
  async getMyGroupTitles(groupId?: string): Promise<MyGroupTitlesResponse> {
    const res = await apiClient.get<ApiResponse<MyGroupTitlesResponse>>(
      API_ENDPOINTS.TITLES.MY_GROUP,
      { params: groupId ? { groupId } : undefined },
    );
    return res.data.data!;
  },

  async saveDraft(payload: SaveTitleDraftPayload): Promise<TitleRoundItem> {
    const res = await apiClient.post<ApiResponse<{ round: TitleRoundItem }>>(
      API_ENDPOINTS.TITLES.SAVE_DRAFT,
      payload,
    );
    return res.data.data!.round;
  },

  async uploadSlotPdf(
    roundId: string,
    slotIndex: number,
    file: File,
  ): Promise<TitleRoundItem> {
    const formData = new FormData();
    formData.append("file", file);

    const res = await apiClient.put<ApiResponse<{ round: TitleRoundItem }>>(
      API_ENDPOINTS.TITLES.UPLOAD_SLOT_FILE(roundId, slotIndex),
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return res.data.data!.round;
  },

  async submitRound(roundId: string): Promise<TitleRoundItem> {
    const res = await apiClient.post<ApiResponse<{ round: TitleRoundItem }>>(
      API_ENDPOINTS.TITLES.SUBMIT_ROUND(roundId),
    );
    return res.data.data!.round;
  },

  async listRounds(
    params: ListTitleRoundsParams,
  ): Promise<PaginatedResponse<TitleRoundItem>> {
    const res = await apiClient.get<PaginatedResponse<TitleRoundItem>>(
      API_ENDPOINTS.TITLES.ROUNDS,
      {
        params: {
          page: params.page,
          limit: params.limit,
          ...(params.status ? { status: params.status } : {}),
          ...(params.cycleId ? { cycleId: params.cycleId } : {}),
          ...(params.search ? { search: params.search } : {}),
          ...(params.sortBy ? { sortBy: params.sortBy } : {}),
          ...(params.sortOrder ? { sortOrder: params.sortOrder } : {}),
        },
      },
    );
    return res.data;
  },

  async getRoundById(roundId: string): Promise<TitleRoundDetailResponse> {
    const res = await apiClient.get<ApiResponse<TitleRoundDetailResponse>>(
      API_ENDPOINTS.TITLES.ROUND_BY_ID(roundId),
    );
    return res.data.data!;
  },

  async startReview(roundId: string): Promise<TitleRoundItem> {
    const res = await apiClient.patch<ApiResponse<{ round: TitleRoundItem }>>(
      API_ENDPOINTS.TITLES.START_REVIEW(roundId),
    );
    return res.data.data!.round;
  },

  async recordDecision(
    roundId: string,
    payload: SubmitTitleDecisionPayload,
  ): Promise<TitleRoundItem> {
    const res = await apiClient.post<ApiResponse<{ round: TitleRoundItem }>>(
      API_ENDPOINTS.TITLES.DECISION(roundId),
      payload,
    );
    return res.data.data!.round;
  },

  async listMonitoring(
    params: TitleMonitoringParams,
  ): Promise<PaginatedResponse<GroupTitleMonitoringItem>> {
    const res = await apiClient.get<PaginatedResponse<GroupTitleMonitoringItem>>(
      API_ENDPOINTS.TITLES.MONITORING,
      {
        params: {
          page: params.page,
          limit: params.limit,
          ...(params.cycleId ? { cycleId: params.cycleId } : {}),
          ...(params.status ? { status: params.status } : {}),
          ...(params.search ? { search: params.search } : {}),
        },
      },
    );
    return res.data;
  },

  async getApprovedTitle(groupId: string): Promise<ApprovedGroupTitleResponse> {
    const res = await apiClient.get<ApiResponse<ApprovedGroupTitleResponse>>(
      API_ENDPOINTS.TITLES.APPROVED_BY_GROUP(groupId),
    );
    return res.data.data!;
  },

  async fetchTitlePdfBlob(titleId: string, download = false): Promise<Blob> {
    const res = await apiClient.get<Blob>(API_ENDPOINTS.TITLES.FILE(titleId), {
      params: download ? { download: "true" } : undefined,
      responseType: "blob",
    });
    return res.data;
  },
};
