import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { taskService } from "../services";
import type {
  CreateTaskPayload,
  ListTasksParams,
  UpdateTaskPayload,
} from "../types";

export const taskKeys = {
  all: ["tasks"] as const,
  groups: () => [...taskKeys.all, "groups"] as const,
  list: (params: ListTasksParams) => [...taskKeys.all, "list", params] as const,
  detail: (taskId: string) => [...taskKeys.all, "detail", taskId] as const,
};

export function useAccessibleTaskGroups() {
  return useQuery({
    queryKey: taskKeys.groups(),
    queryFn: () => taskService.getAccessibleGroups(),
  });
}

export function useTasks(params: ListTasksParams) {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => taskService.listTasks(params),
  });
}

export function useTaskDetail(taskId: string | null) {
  return useQuery({
    queryKey: taskKeys.detail(taskId ?? ""),
    queryFn: () => taskService.getTaskById(taskId!),
    enabled: Boolean(taskId),
  });
}

function useInvalidateTasks(taskId?: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: taskKeys.all });
    if (taskId) {
      void queryClient.invalidateQueries({ queryKey: taskKeys.detail(taskId) });
    }
  };
}

export function useCreateTask() {
  const invalidate = useInvalidateTasks();
  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => taskService.createTask(payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Task created");
      invalidate();
    },
    onError: (err) => {
      notify.error(getFriendlyErrorMessage(err));
    },
  });
}

export function useUpdateTask(taskId: string) {
  const invalidate = useInvalidateTasks(taskId);
  return useMutation({
    mutationFn: (payload: UpdateTaskPayload) =>
      taskService.updateTask(taskId, payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Task updated");
      invalidate();
    },
    onError: (err) => {
      notify.error(getFriendlyErrorMessage(err));
    },
  });
}

export function useAssignTaskMember(taskId: string) {
  const invalidate = useInvalidateTasks(taskId);
  return useMutation({
    mutationFn: (groupMemberId: string) =>
      taskService.assignMember(taskId, groupMemberId),
    onSuccess: (res) => {
      notify.success(res.message ?? "Member assigned");
      invalidate();
    },
    onError: (err) => {
      notify.error(getFriendlyErrorMessage(err));
    },
  });
}

export function useRemoveTaskAssignment(taskId: string) {
  const invalidate = useInvalidateTasks(taskId);
  return useMutation({
    mutationFn: (assignmentId: string) =>
      taskService.removeAssignment(taskId, assignmentId),
    onSuccess: (res) => {
      notify.success(res.message ?? "Assignment removed");
      invalidate();
    },
    onError: (err) => {
      notify.error(getFriendlyErrorMessage(err));
    },
  });
}

export function useAddStudentProgress(taskId: string) {
  const invalidate = useInvalidateTasks(taskId);
  return useMutation({
    mutationFn: (payload: { content: string; percentage?: number }) =>
      taskService.addStudentProgress(taskId, payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Progress updated");
      invalidate();
    },
    onError: (err) => {
      notify.error(getFriendlyErrorMessage(err));
    },
  });
}

export function useAddAdvisorFeedback(taskId: string) {
  const invalidate = useInvalidateTasks(taskId);
  return useMutation({
    mutationFn: (payload: { content: string }) =>
      taskService.addAdvisorFeedback(taskId, payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Feedback recorded");
      invalidate();
    },
    onError: (err) => {
      notify.error(getFriendlyErrorMessage(err));
    },
  });
}
