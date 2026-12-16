"use client";

import { useState } from "react";
import {
  ErrorAlert,
  FilterSelect,
  TableSkeleton,
} from "@/shared/components";
import {
  useAcademicCycles,
  useAcademicGroups,
} from "../hooks/use-academic";
import { GroupOverviewCard } from "./GroupOverviewCard";

export function GroupOverviewSection() {
  const [cycleId, setCycleId] = useState("");
  const cycles = useAcademicCycles();
  const groups = useAcademicGroups(cycleId || undefined);
  const cycleOptions =
    cycles.data?.map((cycle) => ({ value: cycle.id, label: cycle.name })) ?? [];

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-semibold text-[#0F172A]">Group Overview</h2>
        <p className="text-sm text-[#64748B]">
          View project groups and their academic cycles.
        </p>
      </div>

      <div className="max-w-sm">
        <FilterSelect
          value={cycleId}
          onValueChange={setCycleId}
          options={[
            { value: "", label: "All academic cycles" },
            ...cycleOptions,
          ]}
          placeholder="All academic cycles"
          searchPlaceholder="Search cycles..."
          className="!w-full"
        />
      </div>

      {groups.isLoading ? (
        <TableSkeleton rows={4} />
      ) : groups.isError ? (
        <ErrorAlert error={groups.error} />
      ) : !groups.data?.length ? (
        <div className="rounded-none border bg-white p-6 text-sm text-[#64748B]">
          No project groups found.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups.data.map((group) => (
            <GroupOverviewCard key={group.id} group={group} />
          ))}
        </div>
      )}
    </section>
  );
}
