"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { USER_ROLES } from "@/constants";
import { useUsers } from "@/features/identity-access-mngt/users/hooks";
import type { SelectOption } from "@/shared/types";
import { getTodayIso } from "@/shared/utils";
import { useAcademicCycles, useAcademicGroups } from "./use-academic";
import { getCycleStatus } from "../utils/academic-cycles.util";
import {
  filterAndSortGroups,
  type AdvisorFilter,
  type GroupSortField,
  type SortOrder,
} from "../utils/academic-groups.util";

const emptySubscribe = () => () => {};

export function useAcademicGroupsController() {
  const searchParams = useSearchParams();
  const initialCycleId = searchParams.get("cycleId") ?? "";
  const todayIso = useSyncExternalStore(emptySubscribe, getTodayIso, () => "");
  const [search, setSearch] = useState("");
  const [cycleFilter, setCycleFilter] = useState(() => initialCycleId || "ALL");
  const [advisorFilter, setAdvisorFilter] = useState<AdvisorFilter>("ALL");
  const [sortBy, setSortBy] = useState<GroupSortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [createOpen, setCreateOpen] = useState(false);
  const [managingGroupId, setManagingGroupId] = useState<string | null>(null);

  const cyclesQuery = useAcademicCycles();
  const groupsQuery = useAcademicGroups();
  const advisorsQuery = useUsers({
    page: 1,
    limit: 100,
    role: USER_ROLES.ADVISOR,
  });

  const allCycles = useMemo(
    () => cyclesQuery.data ?? [],
    [cyclesQuery.data],
  );
  const allGroups = useMemo(
    () => groupsQuery.data ?? [],
    [groupsQuery.data],
  );

  const filteredGroups = useMemo(
    () =>
      filterAndSortGroups(allGroups, {
        search,
        cycleId: cycleFilter,
        advisorFilter,
        sortBy,
        sortOrder,
      }),
    [allGroups, search, cycleFilter, advisorFilter, sortBy, sortOrder],
  );

  const managingGroup = useMemo(
    () => allGroups.find((group) => group.id === managingGroupId) ?? null,
    [allGroups, managingGroupId],
  );

  const cycleSelectOptions = useMemo<SelectOption[]>(
    () =>
      allCycles.map((cycle) => ({
        value: cycle.id,
        label: cycle.name,
      })),
    [allCycles],
  );

  const cycleFilterOptions = useMemo<SelectOption[]>(
    () => [{ label: "All Cycles", value: "ALL" }, ...cycleSelectOptions],
    [cycleSelectOptions],
  );

  const defaultCycleId = useMemo(() => {
    if (
      cycleFilter !== "ALL" &&
      allCycles.some((cycle) => cycle.id === cycleFilter)
    ) {
      return cycleFilter;
    }
    const active = allCycles.find(
      (cycle) => getCycleStatus(cycle, todayIso) === "ACTIVE",
    );
    return active?.id ?? allCycles[0]?.id ?? "";
  }, [allCycles, cycleFilter, todayIso]);

  const advisorOptions = useMemo<SelectOption[]>(
    () =>
      advisorsQuery.data?.data.map((advisor) => ({
        value: advisor.id,
        label: `${advisor.firstName} ${advisor.lastName}`,
      })) ?? [],
    [advisorsQuery.data],
  );

  const handleSort = (field: string) => {
    const nextField = field as GroupSortField;
    if (sortBy === nextField) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(nextField);
      setSortOrder(
        nextField === "name" || nextField === "cycle" ? "asc" : "desc",
      );
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    cycleFilter !== "ALL" ||
    advisorFilter !== "ALL";

  const resetFilters = () => {
    setSearch("");
    setCycleFilter("ALL");
    setAdvisorFilter("ALL");
  };

  return {
    search,
    setSearch,
    cycleFilter,
    setCycleFilter,
    advisorFilter,
    setAdvisorFilter,
    sortBy,
    sortOrder,
    handleSort,
    hasActiveFilters,
    resetFilters,
    cyclesQuery,
    groupsQuery,
    advisorsQuery,
    filteredGroups,
    cycleSelectOptions,
    cycleFilterOptions,
    defaultCycleId,
    advisorOptions,
    createOpen,
    setCreateOpen,
    managingGroup,
    openManageGroup: setManagingGroupId,
    closeManageGroup: () => setManagingGroupId(null),
  };
}
