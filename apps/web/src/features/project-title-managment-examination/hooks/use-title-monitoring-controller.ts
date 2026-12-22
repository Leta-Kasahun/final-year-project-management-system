"use client";

import { useMemo, useState } from "react";
import { useAcademicCycles } from "@/features/academic-administration/hooks/use-academic";
import { useDebounce } from "@/hooks";
import type {
  GroupTitleMonitoringItem,
  TitleRoundStatus,
} from "../types";
import { useTitleMonitoring } from "./use-titles";

const ALL_VALUE = "ALL";

export function useTitleMonitoringController() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL_VALUE);
  const [cycleFilter, setCycleFilter] = useState<string>(ALL_VALUE);
  const [selectedGroup, setSelectedGroup] =
    useState<GroupTitleMonitoringItem | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const cyclesQuery = useAcademicCycles();
  const monitoringQuery = useTitleMonitoring({
    page,
    limit,
    ...(cycleFilter !== ALL_VALUE ? { cycleId: cycleFilter } : {}),
    ...(statusFilter !== ALL_VALUE
      ? { status: statusFilter as TitleRoundStatus | "NOT_STARTED" }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const cycleFilterOptions = useMemo(
    () => [
      { label: "All Cycles", value: ALL_VALUE },
      ...(cyclesQuery.data ?? []).map((cycle) => ({
        value: cycle.id,
        label: cycle.name,
      })),
    ],
    [cyclesQuery.data],
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== ALL_VALUE ||
    cycleFilter !== ALL_VALUE;

  const resetFilters = () => {
    setSearch("");
    setStatusFilter(ALL_VALUE);
    setCycleFilter(ALL_VALUE);
    setPage(1);
  };

  return {
    page,
    search,
    statusFilter,
    cycleFilter,
    cycleFilterOptions,
    debouncedSearch,
    hasActiveFilters,
    resetFilters,
    monitoringQuery,
    selectedGroup,
    openGroupDetail: setSelectedGroup,
    closeGroupDetail: () => setSelectedGroup(null),
    setPage,
    setLimit: (nextLimit: number) => {
      setLimit(nextLimit);
      setPage(1);
    },
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
    setCycleFilter: (val: string) => {
      setCycleFilter(val);
      setPage(1);
    },
  };
}
