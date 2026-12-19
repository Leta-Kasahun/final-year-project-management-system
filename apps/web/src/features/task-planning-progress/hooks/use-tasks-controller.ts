"use client";

import { useMemo, useState } from "react";
import { USER_ROLES } from "@/constants";
import { useDebounce } from "@/hooks";
import type { SelectOption } from "@/shared/types";
import { useAuthStore } from "@/stores";
import { useAccessibleTaskGroups, useTasks } from "./useTasks";
import type { TaskPriority, TaskStatus } from "../types";
import { ALL_TASKS_FILTER } from "../utils/task-ui.util";

export function useTasksController() {
  const user = useAuthStore((s) => s.user);
  const isStudent = user?.role === USER_ROLES.STUDENT;
  const isAdvisor = user?.role === USER_ROLES.ADVISOR;
  const isAllowed =
    isStudent || isAdvisor || user?.role === USER_ROLES.DEPARTMENT_HEAD;

  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState(ALL_TASKS_FILTER);
  const [status, setStatus] = useState(ALL_TASKS_FILTER);
  const [priority, setPriority] = useState(ALL_TASKS_FILTER);
  const [overdue, setOverdue] = useState(ALL_TASKS_FILTER);
  const [reportingWeek, setReportingWeek] = useState(ALL_TASKS_FILTER);
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const groupsQuery = useAccessibleTaskGroups();
  const groups = useMemo(
    () => groupsQuery.data?.data.groups ?? [],
    [groupsQuery.data],
  );

  const tasksQuery = useTasks({
    ...(groupId !== ALL_TASKS_FILTER ? { groupId } : {}),
    ...(status !== ALL_TASKS_FILTER ? { status: status as TaskStatus } : {}),
    ...(priority !== ALL_TASKS_FILTER
      ? { priority: priority as TaskPriority }
      : {}),
    ...(overdue !== ALL_TASKS_FILTER
      ? { overdue: overdue as "true" | "false" }
      : {}),
    ...(reportingWeek !== ALL_TASKS_FILTER
      ? { reportingWeek: Number(reportingWeek) }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page,
    limit: 20,
  });

  const groupFilterOptions = useMemo<SelectOption[]>(
    () => [
      { value: ALL_TASKS_FILTER, label: "All Groups" },
      ...groups.map((g) => ({ value: g.id, label: g.name })),
    ],
    [groups],
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    groupId !== ALL_TASKS_FILTER ||
    status !== ALL_TASKS_FILTER ||
    priority !== ALL_TASKS_FILTER ||
    overdue !== ALL_TASKS_FILTER ||
    reportingWeek !== ALL_TASKS_FILTER;

  const resetFilters = () => {
    setSearch("");
    setGroupId(ALL_TASKS_FILTER);
    setStatus(ALL_TASKS_FILTER);
    setPriority(ALL_TASKS_FILTER);
    setOverdue(ALL_TASKS_FILTER);
    setReportingWeek(ALL_TASKS_FILTER);
    setPage(1);
  };

  return {
    user,
    isStudent,
    isAdvisor,
    isAllowed,
    search,
    debouncedSearch,
    groupId,
    status,
    priority,
    overdue,
    reportingWeek,
    page,
    createOpen,
    selectedTaskId,
    groupsQuery,
    groups,
    tasksQuery,
    taskData: tasksQuery.data?.data,
    groupFilterOptions,
    hasActiveFilters,
    resetFilters,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    setGroupId: (val: string) => {
      setGroupId(val);
      setPage(1);
    },
    setStatus: (val: string) => {
      setStatus(val);
      setPage(1);
    },
    setPriority: (val: string) => {
      setPriority(val);
      setPage(1);
    },
    setOverdue: (val: string) => {
      setOverdue(val);
      setPage(1);
    },
    setReportingWeek: (val: string) => {
      setReportingWeek(val);
      setPage(1);
    },
    setPage,
    setCreateOpen,
    setSelectedTaskId,
  };
}
