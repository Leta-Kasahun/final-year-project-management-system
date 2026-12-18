"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { USER_ROLES } from "@/constants";
import { useUsers } from "@/features/identity-access-mngt/users/hooks";
import type { SelectOption } from "@/shared/types";
import { getTodayIso } from "@/shared/utils";
import { useAcademicCycles } from "./use-academic";
import type { AcademicCycle } from "../types";
import {
  filterAndSortCycles,
  getCycleStatus,
  type CycleSortField,
  type CycleStatusFilter,
  type SortOrder,
} from "../utils/academic-cycles.util";

const emptySubscribe = () => () => {};

export function useAcademicCyclesController() {
  const todayIso = useSyncExternalStore(emptySubscribe, getTodayIso, () => "");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CycleStatusFilter>("ALL");
  const [sortBy, setSortBy] = useState<CycleSortField>("startDate");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<AcademicCycle | null>(null);
  const [deletingCycle, setDeletingCycle] = useState<AcademicCycle | null>(null);
  const [registerState, setRegisterState] = useState<{
    open: boolean;
    initialCycleId: string;
  }>({ open: false, initialCycleId: "" });

  const cyclesQuery = useAcademicCycles();
  const studentsQuery = useUsers({
    page: 1,
    limit: 100,
    role: USER_ROLES.STUDENT,
  });

  const allCycles = useMemo(
    () => cyclesQuery.data ?? [],
    [cyclesQuery.data],
  );

  const filteredCycles = useMemo(
    () =>
      filterAndSortCycles(
        allCycles,
        {
          search,
          status: statusFilter,
          sortBy,
          sortOrder,
        },
        todayIso,
      ),
    [allCycles, search, statusFilter, sortBy, sortOrder, todayIso],
  );

  const cycleOptions = useMemo<SelectOption[]>(
    () =>
      allCycles.map((cycle) => ({
        value: cycle.id,
        label: cycle.name,
      })),
    [allCycles],
  );

  const studentOptions = useMemo<SelectOption[]>(
    () =>
      studentsQuery.data?.data.map((student) => ({
        value: student.id,
        label: `${student.firstName} ${student.lastName} (${student.studentId || student.username})`,
      })) ?? [],
    [studentsQuery.data],
  );

  const defaultCycleId = useMemo(() => {
    const active = allCycles.find(
      (cycle) => getCycleStatus(cycle, todayIso) === "ACTIVE",
    );
    return active?.id ?? allCycles[0]?.id ?? "";
  }, [allCycles, todayIso]);

  const handleSort = (field: string) => {
    const nextField = field as CycleSortField;
    if (sortBy === nextField) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(nextField);
      setSortOrder(nextField === "name" ? "asc" : "desc");
    }
  };

  const openRegisterDialog = (cycleId?: string) => {
    setRegisterState({
      open: true,
      initialCycleId: cycleId ?? defaultCycleId,
    });
  };

  const handleRegisterOpenChange = (open: boolean) => {
    setRegisterState((prev) => ({ ...prev, open }));
  };

  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== "ALL";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
  };

  const cycleDialogOpen = createOpen || editingCycle !== null;

  const handleCycleDialogOpenChange = (open: boolean) => {
    if (!open) {
      setCreateOpen(false);
      setEditingCycle(null);
    } else {
      setCreateOpen(true);
    }
  };

  return {
    todayIso,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    sortBy,
    sortOrder,
    handleSort,
    hasActiveFilters,
    resetFilters,
    cyclesQuery,
    studentsQuery,
    totalCyclesCount: allCycles.length,
    filteredCycles,
    cycleOptions,
    studentOptions,
    createOpen,
    setCreateOpen,
    editingCycle,
    setEditingCycle,
    deletingCycle,
    setDeletingCycle,
    cycleDialogOpen,
    handleCycleDialogOpenChange,
    registerOpen: registerState.open,
    registerInitialCycleId: registerState.initialCycleId,
    openRegisterDialog,
    handleRegisterOpenChange,
  };
}
