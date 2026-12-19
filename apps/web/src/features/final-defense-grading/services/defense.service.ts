import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse, PaginatedResponse } from "@/shared/types";
import type {
  CreateDefensePayload,
  DefenseDetailItem,
  DefenseSummaryItem,
  DraftGradeEntryPayload,
  EligibleDefenseGroupItem,
  ExaminerOption,
  ListDefensesParams,
  ListEligibleGroupsParams,
  SubmitGradeEntryPayload,
  UpdateDefensePayload,
} from "../types";

export const defenseService = {
  async listEligibleGroups(
    params: ListEligibleGroupsParams,
  ): Promise<PaginatedResponse<EligibleDefenseGroupItem>> {
    const res = await apiClient.get<PaginatedResponse<EligibleDefenseGroupItem>>(
      API_ENDPOINTS.DEFENSES.ELIGIBLE_GROUPS,
      {
        params: {
          page: params.page,
          limit: params.limit,
          ...(params.search ? { search: params.search } : {}),
          ...(params.onlyWithoutDefense !== undefined
            ? { onlyWithoutDefense: String(params.onlyWithoutDefense) }
            : {}),
        },
      },
    );
    return res.data;
  },

  async listExaminers(): Promise<ExaminerOption[]> {
    const res = await apiClient.get<ApiResponse<{ examiners: ExaminerOption[] }>>(
      API_ENDPOINTS.DEFENSES.EXAMINERS,
    );
    return res.data.data?.examiners ?? [];
  },

  async listDefenses(
    params: ListDefensesParams,
  ): Promise<PaginatedResponse<DefenseSummaryItem>> {
    const res = await apiClient.get<PaginatedResponse<DefenseSummaryItem>>(
      API_ENDPOINTS.DEFENSES.BASE,
      {
        params: {
          page: params.page,
          limit: params.limit,
          ...(params.status ? { status: params.status } : {}),
          ...(params.cycleId ? { cycleId: params.cycleId } : {}),
          ...(params.examinerId ? { examinerId: params.examinerId } : {}),
          ...(params.search ? { search: params.search } : {}),
          ...(params.sortBy ? { sortBy: params.sortBy } : {}),
          ...(params.sortOrder ? { sortOrder: params.sortOrder } : {}),
        },
      },
    );
    return res.data;
  },

  async getDefenseById(defenseId: string): Promise<DefenseDetailItem> {
    const res = await apiClient.get<ApiResponse<{ defense: DefenseDetailItem }>>(
      API_ENDPOINTS.DEFENSES.BY_ID(defenseId),
    );
    return res.data.data!.defense;
  },

  async createDefense(payload: CreateDefensePayload): Promise<DefenseDetailItem> {
    const res = await apiClient.post<ApiResponse<{ defense: DefenseDetailItem }>>(
      API_ENDPOINTS.DEFENSES.BASE,
      payload,
    );
    return res.data.data!.defense;
  },

  async updateDefense(
    defenseId: string,
    payload: UpdateDefensePayload,
  ): Promise<DefenseDetailItem> {
    const res = await apiClient.patch<ApiResponse<{ defense: DefenseDetailItem }>>(
      API_ENDPOINTS.DEFENSES.BY_ID(defenseId),
      payload,
    );
    return res.data.data!.defense;
  },

  async saveDraftGrades(
    defenseId: string,
    grades: readonly DraftGradeEntryPayload[],
  ): Promise<DefenseDetailItem> {
    const res = await apiClient.put<ApiResponse<{ defense: DefenseDetailItem }>>(
      API_ENDPOINTS.DEFENSES.GRADES(defenseId),
      { grades },
    );
    return res.data.data!.defense;
  },

  async submitGrades(
    defenseId: string,
    grades: readonly SubmitGradeEntryPayload[],
  ): Promise<DefenseDetailItem> {
    const res = await apiClient.post<ApiResponse<{ defense: DefenseDetailItem }>>(
      API_ENDPOINTS.DEFENSES.SUBMIT_GRADES(defenseId),
      { grades },
    );
    return res.data.data!.defense;
  },

  async fetchSrsFileBlob(defenseId: string, download = false): Promise<Blob> {
    const res = await apiClient.get<Blob>(
      API_ENDPOINTS.DEFENSES.SRS_FILE(defenseId),
      {
        params: download ? { download: "true" } : undefined,
        responseType: "blob",
      },
    );
    return res.data;
  },

  async fetchTitleFileBlob(titleId: string, download = false): Promise<Blob> {
    const res = await apiClient.get<Blob>(API_ENDPOINTS.TITLES.FILE(titleId), {
      params: download ? { download: "true" } : undefined,
      responseType: "blob",
    });
    return res.data;
  },
};
