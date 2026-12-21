"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { appealService } from "../services/appeal.service";
import type { ListAppealsParams } from "../types/appeal.types";

export const appealKeys = {
  all: ["appeals"] as const,
  eligible: () => [...appealKeys.all, "eligible"] as const,
  my: (params?: ListAppealsParams) => [...appealKeys.all, "my", params] as const,
  department: (params?: ListAppealsParams) =>
    [...appealKeys.all, "department", params] as const,
  assigned: (params?: ListAppealsParams) =>
    [...appealKeys.all, "assigned", params] as const,
  advisor: (params?: ListAppealsParams) =>
    [...appealKeys.all, "advisor", params] as const,
  committees: () => [...appealKeys.all, "committees"] as const,
  reviewers: () => [...appealKeys.all, "reviewers"] as const,
  detail: (id: string) => [...appealKeys.all, "detail", id] as const,
};

export function useEligibleResults() {
  return useQuery({
    queryKey: appealKeys.eligible(),
    queryFn: () => appealService.listEligibleResults(),
  });
}

export function useMyAppeals(params?: ListAppealsParams) {
  return useQuery({
    queryKey: appealKeys.my(params),
    queryFn: () => appealService.listMyAppeals(params),
  });
}

export function useDepartmentAppeals(params?: ListAppealsParams) {
  return useQuery({
    queryKey: appealKeys.department(params),
    queryFn: () => appealService.listDepartmentAppeals(params),
  });
}

export function useAssignedAppeals(params?: ListAppealsParams) {
  return useQuery({
    queryKey: appealKeys.assigned(params),
    queryFn: () => appealService.listAssignedAppeals(params),
  });
}

export function useAdvisorDisputes(params?: ListAppealsParams) {
  return useQuery({
    queryKey: appealKeys.advisor(params),
    queryFn: () => appealService.listAdvisorDisputes(params),
  });
}

export function useAppealCommittees() {
  return useQuery({
    queryKey: appealKeys.committees(),
    queryFn: () => appealService.listCommittees(),
  });
}

export function useAppealReviewers() {
  return useQuery({
    queryKey: appealKeys.reviewers(),
    queryFn: () => appealService.listIndependentReviewers(),
  });
}

export function useAppealDetail(appealId: string | null) {
  return useQuery({
    queryKey: appealKeys.detail(appealId ?? ""),
    queryFn: () => appealService.getDetail(appealId!),
    enabled: Boolean(appealId),
  });
}

export function useInvalidateAppeals() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: appealKeys.all });
}

export function useSubmitAppeal() {
  const invalidate = useInvalidateAppeals();
  return useMutation({
    mutationFn: appealService.submitAppeal,
    onSuccess: invalidate,
  });
}
