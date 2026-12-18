import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib";
import type { ApiResponse } from "@/shared/types";
import type {
  AcademicCycle,
  CreateCyclePayload,
  CreateGroupPayload,
  CycleRegistration,
  ProjectGroup,
  UpdateCyclePayload,
} from "../types";

export const academicService = {
  async listCycles(): Promise<AcademicCycle[]> {
    const res = await apiClient.get<ApiResponse<AcademicCycle[]>>(
      API_ENDPOINTS.ACADEMIC.CYCLES,
    );
    return res.data.data!;
  },

  async createCycle(payload: CreateCyclePayload): Promise<AcademicCycle> {
    const res = await apiClient.post<ApiResponse<AcademicCycle>>(
      API_ENDPOINTS.ACADEMIC.CYCLES,
      payload,
    );
    return res.data.data!;
  },

  async updateCycle(
    id: string,
    payload: UpdateCyclePayload,
  ): Promise<AcademicCycle> {
    const res = await apiClient.patch<ApiResponse<AcademicCycle>>(
      API_ENDPOINTS.ACADEMIC.CYCLE_BY_ID(id),
      payload,
    );
    return res.data.data!;
  },

  async deleteCycle(id: string): Promise<{ id: string }> {
    const res = await apiClient.delete<ApiResponse<{ id: string }>>(
      API_ENDPOINTS.ACADEMIC.CYCLE_BY_ID(id),
    );
    return res.data.data!;
  },

  async listRegistrations(cycleId: string): Promise<CycleRegistration[]> {
    const res = await apiClient.get<ApiResponse<CycleRegistration[]>>(
      API_ENDPOINTS.ACADEMIC.REGISTRATIONS,
      { params: { cycleId } },
    );
    return res.data.data!;
  },

  async registerStudent(studentUserId: string, cycleId: string) {
    const res = await apiClient.post(
      API_ENDPOINTS.ACADEMIC.REGISTRATIONS,
      { studentUserId, cycleId },
    );
    return res.data;
  },

  async listGroups(cycleId?: string): Promise<ProjectGroup[]> {
    const res = await apiClient.get<ApiResponse<ProjectGroup[]>>(
      API_ENDPOINTS.ACADEMIC.GROUPS,
      { params: cycleId ? { cycleId } : {} },
    );
    return res.data.data!;
  },

  async createGroup(payload: CreateGroupPayload): Promise<ProjectGroup> {
    const res = await apiClient.post<ApiResponse<ProjectGroup>>(
      API_ENDPOINTS.ACADEMIC.GROUPS,
      payload,
    );
    return res.data.data!;
  },

  async addMember(groupId: string, studentUserId: string) {
    const res = await apiClient.post(
      API_ENDPOINTS.ACADEMIC.ADD_MEMBER(groupId),
      { studentUserId },
    );
    return res.data.data;
  },

  async removeMember(memberId: string) {
    const res = await apiClient.delete(
      API_ENDPOINTS.ACADEMIC.REMOVE_MEMBER(memberId),
    );
    return res.data.data;
  },

  async setLeader(groupId: string, memberId: string) {
    const res = await apiClient.patch(
      API_ENDPOINTS.ACADEMIC.SET_LEADER(groupId, memberId),
    );
    return res.data.data;
  },

  async assignAdvisor(groupId: string, advisorUserId: string) {
    const res = await apiClient.put(
      API_ENDPOINTS.ACADEMIC.ASSIGN_ADVISOR(groupId),
      { advisorUserId },
    );
    return res.data.data;
  },
};