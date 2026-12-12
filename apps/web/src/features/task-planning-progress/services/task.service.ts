import { API_ENDPOINTS } from "@/constants";
import { apiClient } from "@/lib/apiClient";
import type {
  AccessibleGroupsResponse,
  CreateTaskPayload,
  ListTasksParams,
  TaskDetailResponse,
  TaskListResponse,
  UpdateTaskPayload,
} from "../types";

export const taskService = {
  async getAccessibleGroups(): Promise<AccessibleGroupsResponse> {
    const response = await apiClient.get<AccessibleGroupsResponse>(
      API_ENDPOINTS.TASKS.MY_GROUPS,
    );
    return response.data;
  },

  async listTasks(params?: ListTasksParams): Promise<TaskListResponse> {
    const response = await apiClient.get<TaskListResponse>(
      API_ENDPOINTS.TASKS.BASE,
      { params },
    );
    return response.data;
  },

  async getTaskById(taskId: string): Promise<TaskDetailResponse> {
    const response = await apiClient.get<TaskDetailResponse>(
      API_ENDPOINTS.TASKS.BY_ID(taskId),
    );
    return response.data;
  },

  async createTask(payload: CreateTaskPayload): Promise<TaskDetailResponse> {
    const response = await apiClient.post<TaskDetailResponse>(
      API_ENDPOINTS.TASKS.BASE,
      payload,
    );
    return response.data;
  },

  async updateTask(
    taskId: string,
    payload: UpdateTaskPayload,
  ): Promise<TaskDetailResponse> {
    const response = await apiClient.patch<TaskDetailResponse>(
      API_ENDPOINTS.TASKS.BY_ID(taskId),
      payload,
    );
    return response.data;
  },

  async assignMember(
    taskId: string,
    groupMemberId: string,
  ): Promise<TaskDetailResponse> {
    const response = await apiClient.post<TaskDetailResponse>(
      API_ENDPOINTS.TASKS.ASSIGNMENTS(taskId),
      { groupMemberId },
    );
    return response.data;
  },

  async removeAssignment(
    taskId: string,
    assignmentId: string,
  ): Promise<TaskDetailResponse> {
    const response = await apiClient.delete<TaskDetailResponse>(
      API_ENDPOINTS.TASKS.REMOVE_ASSIGNMENT(taskId, assignmentId),
    );
    return response.data;
  },

  async addStudentProgress(
    taskId: string,
    payload: { content: string; percentage?: number },
  ): Promise<TaskDetailResponse> {
    const response = await apiClient.post<TaskDetailResponse>(
      API_ENDPOINTS.TASKS.PROGRESS(taskId),
      payload,
    );
    return response.data;
  },

  async addAdvisorFeedback(
    taskId: string,
    payload: { content: string },
  ): Promise<TaskDetailResponse> {
    const response = await apiClient.post<TaskDetailResponse>(
      API_ENDPOINTS.TASKS.FEEDBACK(taskId),
      payload,
    );
    return response.data;
  },
};
