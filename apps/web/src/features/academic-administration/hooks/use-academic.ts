"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@/lib/apiClient";
import { notify } from "@/shared/utils";
import { academicService } from "../services/academic.service";
import type {
  AcademicCycle,
  CreateCyclePayload,
  CreateGroupPayload,
  ProjectGroup,
  UpdateCyclePayload,
} from "../types";

export const academicKeys = {
  cycles: ["academic", "cycles"] as const,
  registrations: (cycleId?: string) =>
    ["academic", "registrations", cycleId] as const,
  groups: (cycleId?: string) => ["academic", "groups", cycleId] as const,
};

export function useAcademicCycles() {
  return useQuery({
    queryKey: academicKeys.cycles,
    queryFn: academicService.listCycles,
  });
}

export function useCycleRegistrations(cycleId?: string) {
  return useQuery({
    queryKey: academicKeys.registrations(cycleId),
    queryFn: () => academicService.listRegistrations(cycleId!),
    enabled: Boolean(cycleId),
  });
}

export function useCreateCycle() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCyclePayload) =>
      academicService.createCycle(payload),
    onSuccess: async (createdCycle) => {
      client.setQueryData<AcademicCycle[]>(
        academicKeys.cycles,
        (existing = []) => [
          createdCycle,
          ...existing.filter((cycle) => cycle.id !== createdCycle.id),
        ],
      );
      notify.success("Academic cycle created successfully.");
      await client.invalidateQueries({
        queryKey: academicKeys.cycles,
        refetchType: "active",
      });
    },
    onError: (error) => notify.error(error),
  });
}

export function useUpdateCycle() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCyclePayload }) =>
      academicService.updateCycle(id, payload),
    onSuccess: async (updatedCycle) => {
      client.setQueryData<AcademicCycle[]>(
        academicKeys.cycles,
        (existing = []) =>
          existing.map((cycle) =>
            cycle.id === updatedCycle.id ? updatedCycle : cycle,
          ),
      );
      notify.success("Academic cycle updated successfully.");
      await client.invalidateQueries({
        queryKey: academicKeys.cycles,
        refetchType: "active",
      });
    },
    onError: (error) => notify.error(error),
  });
}

export function useDeleteCycle() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => academicService.deleteCycle(id),
    onSuccess: async (deleted) => {
      client.setQueryData<AcademicCycle[]>(
        academicKeys.cycles,
        (existing = []) => existing.filter((cycle) => cycle.id !== deleted.id),
      );
      notify.success("Academic cycle deleted successfully.");
      await client.invalidateQueries({
        queryKey: academicKeys.cycles,
        refetchType: "active",
      });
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
      client.invalidateQueries({ queryKey: ["academic", "registrations"] });
      notify.success("Student registered successfully.");
    },
    onError: (error) => notify.error(error),
  });
}

export interface BatchRegisterResult {
  registeredIds: string[];
  alreadyRegisteredIds: string[];
  failedIds: string[];
  firstFailure: unknown;
}

export function useRegisterStudents() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      cycleId: string;
      studentUserIds: string[];
    }): Promise<BatchRegisterResult> => {
      const registeredIds: string[] = [];
      const alreadyRegisteredIds: string[] = [];
      const failedIds: string[] = [];
      let firstFailure: unknown = null;

      for (const studentUserId of input.studentUserIds) {
        try {
          await academicService.registerStudent(studentUserId, input.cycleId);
          registeredIds.push(studentUserId);
        } catch (error) {
          if (error instanceof ApiClientError && error.statusCode === 409) {
            alreadyRegisteredIds.push(studentUserId);
          } else {
            failedIds.push(studentUserId);
            if (!firstFailure) firstFailure = error;
          }
        }
      }

      if (registeredIds.length === 0) {
        if (firstFailure) throw firstFailure;
        throw new Error(
          alreadyRegisteredIds.length === 1
            ? "The selected student is already registered in this cycle."
            : "All selected students are already registered in this cycle.",
        );
      }

      return {
        registeredIds,
        alreadyRegisteredIds,
        failedIds,
        firstFailure,
      };
    },
    onSuccess: (result) => {
      client.invalidateQueries({ queryKey: academicKeys.cycles });
      client.invalidateQueries({ queryKey: ["academic", "registrations"] });
      const count = result.registeredIds.length;
      const skipped = result.alreadyRegisteredIds.length;
      const failed = result.failedIds.length;

      if (skipped === 0 && failed === 0) {
        notify.success(
          count === 1
            ? "Student registered successfully."
            : `${count} students registered successfully.`,
        );
        return;
      }

      const notes = [
        skipped > 0 ? `${skipped} already registered` : null,
        failed > 0 ? `${failed} failed` : null,
      ]
        .filter(Boolean)
        .join(", ");

      notify.success(`Registered ${count} student(s) (${notes}).`);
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
    onSuccess: async (createdGroup) => {
      client.setQueryData<ProjectGroup[]>(
        academicKeys.groups(undefined),
        (existing = []) => [
          createdGroup,
          ...existing.filter((group) => group.id !== createdGroup.id),
        ],
      );
      notify.success("Project group created successfully.");
      client.invalidateQueries({ queryKey: ["academic", "registrations"] });
      await client.invalidateQueries({
        queryKey: ["academic", "groups"],
        refetchType: "active",
      });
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
      client.invalidateQueries({ queryKey: ["academic", "registrations"] });
      notify.success(successMessage);
    },
    onError: (error) => notify.error(error),
  });
}