"use client";

import { useState } from "react";
import { useDebounce } from "@/hooks";
import type { TitleRoundStatus } from "../types";
import { useTitleMonitoring } from "./use-titles";

const ALL_STATUSES = "ALL";

export function useTitleMonitoringController() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);

  const debouncedSearch = useDebounce(search, 300);

  const monitoringQuery = useTitleMonitoring({
    page,
    limit: 10,
    ...(statusFilter !== ALL_STATUSES
      ? { status: statusFilter as TitleRoundStatus | "NOT_STARTED" }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  return {
    page,
    search,
    statusFilter,
    debouncedSearch,
    monitoringQuery,
    setPage,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
  };
}
