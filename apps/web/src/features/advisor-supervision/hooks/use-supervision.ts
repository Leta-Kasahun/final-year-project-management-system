"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { supervisionService } from "../services";
import type {
  CreateFeedbackPayload,
  CreateReportPayload,
  DepartmentOverviewParams,
  FeedbackListParams,
  ListReportsParams,
  SaveEvaluationsPayload,
  UpdateReportPayload,
} from "../types";

export const supervisionKeys = {
  all: ["supervision"] as const,
  config: () => [...supervisionKeys.all, "config"] as const,
  overview: () => [...supervisionKeys.all, "overview"] as const,
  department: (params: DepartmentOverviewParams) =>
    [...supervisionKeys.all, "department", params] as const,
  group: (groupId: string) =>
    [...supervisionKeys.all, "group", groupId] as const,
  reports: (params: ListReportsParams) =>
    [...supervisionKeys.all, "reports", params] as const,
  report: (reportId: string) =>
    [...supervisionKeys.all, "report", reportId] as const,
  feedback: (params: FeedbackListParams) =>
    [...supervisionKeys.all, "feedback", params] as const,
};

export function useSupervisionConfig() {
  return useQuery({
    queryKey: supervisionKeys.config(),
    queryFn: supervisionService.getConfig,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdvisorOverview() {
  return useQuery({
    queryKey: supervisionKeys.overview(),
    queryFn: supervisionService.getAdvisorOverview,
  });
}

export function useDepartmentOverview(params: DepartmentOverviewParams) {
  return useQuery({
    queryKey: supervisionKeys.department(params),
    queryFn: () => supervisionService.getDepartmentOverview(params),
  });
}

export function useGroupSupervision(groupId: string | null) {
  return useQuery({
    queryKey: supervisionKeys.group(groupId ?? ""),
    queryFn: () => supervisionService.getGroupDetail(groupId!),
    enabled: Boolean(groupId),
  });
}

export function useWeeklyReports(params: ListReportsParams) {
  return useQuery({
    queryKey: supervisionKeys.reports(params),
    queryFn: () => supervisionService.listReports(params),
  });
}

export function useWeeklyReport(reportId: string | null) {
  return useQuery({
    queryKey: supervisionKeys.report(reportId ?? ""),
    queryFn: () => supervisionService.getReport(reportId!),
    enabled: Boolean(reportId),
  });
}

export function useFeedbackList(params: FeedbackListParams) {
  return useQuery({
    queryKey: supervisionKeys.feedback(params),
    queryFn: () => supervisionService.listFeedback(params),
  });
}

function useInvalidateSupervision() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: supervisionKeys.all });
  };
}

export function useCreateReport() {
  const invalidate = useInvalidateSupervision();
  return useMutation({
    mutationFn: (payload: CreateReportPayload) =>
      supervisionService.createReport(payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Weekly report draft created");
      invalidate();
    },
    onError: (error) => notify.error(getFriendlyErrorMessage(error)),
  });
}

export function useUpdateReport(reportId: string) {
  const invalidate = useInvalidateSupervision();
  return useMutation({
    mutationFn: (payload: UpdateReportPayload) =>
      supervisionService.updateReport(reportId, payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Weekly report updated");
      invalidate();
    },
    onError: (error) => notify.error(getFriendlyErrorMessage(error)),
  });
}

export function useSubmitReport() {
  const invalidate = useInvalidateSupervision();
  return useMutation({
    mutationFn: (reportId: string) =>
      supervisionService.submitReport(reportId),
    onSuccess: (res) => {
      notify.success(
        res.message ?? "Weekly report submitted for review",
      );
      invalidate();
    },
    onError: (error) => notify.error(getFriendlyErrorMessage(error)),
  });
}

export function useReviewReport() {
  const invalidate = useInvalidateSupervision();
  return useMutation({
    mutationFn: ({
      reportId,
      reviewComments,
    }: {
      reportId: string;
      reviewComments: string;
    }) => supervisionService.reviewReport(reportId, reviewComments),
    onSuccess: (res) => {
      notify.success(res.message ?? "Weekly report reviewed");
      invalidate();
    },
    onError: (error) => notify.error(getFriendlyErrorMessage(error)),
  });
}

export function useSaveEvaluations(reportId: string) {
  const invalidate = useInvalidateSupervision();
  return useMutation({
    mutationFn: (payload: SaveEvaluationsPayload) =>
      supervisionService.saveEvaluations(reportId, payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Student evaluations saved");
      invalidate();
    },
    onError: (error) => notify.error(getFriendlyErrorMessage(error)),
  });
}

export function useCreateFeedback() {
  const invalidate = useInvalidateSupervision();
  return useMutation({
    mutationFn: (payload: CreateFeedbackPayload) =>
      supervisionService.createFeedback(payload),
    onSuccess: (res) => {
      notify.success(res.message ?? "Supervision feedback recorded");
      invalidate();
    },
    onError: (error) => notify.error(getFriendlyErrorMessage(error)),
  });
}
