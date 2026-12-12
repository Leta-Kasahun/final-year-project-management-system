"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notify } from "@/shared/utils";
import { academicService } from "../services/academic.service";
import type {
  CreateCyclePayload,
  CreateGroupPayload,
} from "../types";

export const academicKeys = {
  cycles: ["academic", "cycles"] as const,
  groups: (cycleId?: string) => ["academic", "groups", cycleId] as const,
};

export function useAcademicCycles() {
  return useQuery({
    queryKey: academicKeys.cycles,
    queryFn: academicService.listCycles,
  });
}

export function useCreateCycle() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCyclePayload) =>
      academicService.createCycle(payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: academicKeys.cycles });
      notify.success("Academic cycle created successfully.");
    },
    onError: (error) => notify.error(error),
  });
}

export function useRegisterStudent() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (input: { studentUserId: string; cycleId: string }) =>
      academicService.registerStudent(input.studentUserId, input.cycleId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: academicKeys.cycles });
      notify.success("Student registered successfully.");
    },
    onError: (error) => notify.error(error),
  });
}

export function useAcademicGroups(cycleId?: string) {
  return useQuery({
    queryKey: academicKeys.groups(cycleId),
    queryFn: () => academicService.listGroups(cycleId),
  });
}

export function useCreateGroup() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateGroupPayload) =>
      academicService.createGroup(payload),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["academic", "groups"] });
      notify.success("Project group created successfully.");
    },
    onError: (error) => notify.error(error),
  });
}

export function useAcademicAction(
  action: (input: { groupId: string; value: string }) => Promise<unknown>,
  successMessage: string,
) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["academic", "groups"] });
      notify.success(successMessage);
    },
    onError: (error) => notify.error(error),
  });
}