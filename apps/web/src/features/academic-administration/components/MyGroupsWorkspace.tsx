"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROUTES, USER_ROLES } from "@/constants";
import { AdvisorApprovedTitleBlock } from "@/features/project-title-managment-examination";
import {
  ComingSoonCard,
  DashboardSkeleton,
  ErrorAlert,
  FilterMenu,
  SearchHighlight,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { useAuthStore } from "@/stores";
import { useAcademicCycles, useAcademicGroups } from "../hooks/use-academic";
import { formatPersonName, getGroupAdvisor } from "../utils/academic-groups.util";

export default function MyGroupsWorkspace() {
  const currentUser = useAuthStore((s) => s.user);
  const cyclesQuery = useAcademicCycles();
  const groupsQuery = useAcademicGroups();

  const [search, setSearch] = useState("");
  const [cycleFilter, setCycleFilter] = useState("ALL");

  const allGroups = useMemo(() => groupsQuery.data ?? [], [groupsQuery.data]);

  const cycleFilterOptions = useMemo(
    () => [
      { label: "All Cycles", value: "ALL" },
      ...(cyclesQuery.data ?? []).map((cycle) => ({
        value: cycle.id,
        label: cycle.name,
      })),
    ],
    [cyclesQuery.data],
  );

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allGroups.filter((group) => {
      if (cycleFilter !== "ALL" && group.academicCycleId !== cycleFilter) {
        return false;
      }
      if (!query) return true;

      if (group.name.toLowerCase().includes(query)) return true;
      if (group.academicCycle.name.toLowerCase().includes(query)) return true;

      const advisor = getGroupAdvisor(group);
      if (advisor && formatPersonName(advisor).toLowerCase().includes(query)) {
        return true;
      }

      return group.members.some((member) => {
        const name = formatPersonName(member.student.user).toLowerCase();
        const sid = member.student.user.studentId?.toLowerCase() ?? "";
        return name.includes(query) || sid.includes(query);
      });
    });
  }, [allGroups, cycleFilter, search]);

  if (!currentUser) {
    return <DashboardSkeleton />;
  }

  const isAllowed =
    currentUser.role === USER_ROLES.STUDENT ||
    currentUser.role === USER_ROLES.ADVISOR;

  if (!isAllowed) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="My Groups is only available to students and advisors."
      />
    );
  }

  const isAdvisor = currentUser.role === USER_ROLES.ADVISOR;
  const hasActiveFilters = Boolean(search.trim()) || cycleFilter !== "ALL";
  const showToolbar = allGroups.length > 1 || hasActiveFilters;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-h1">My Groups</h1>
          <p className="text-body">
            {isAdvisor
              ? "View your assigned project groups, members, and approved project titles."
              : "View your project group, teammates, assigned advisor, and approved project title."}
          </p>
        </div>

        {!isAdvisor && allGroups.length > 0 ? (
          <Link
            href={ROUTES.STUDENT_TITLES}
            className="inline-flex h-10 items-center border border-border-default bg-bg-surface px-4 text-sm font-medium text-text-primary transition-colors hover:bg-bg-hover"
          >
            Project Titles
          </Link>
        ) : null}
      </div>

      {showToolbar ? (
        <TableToolbar
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search groups, members, or cycles..."
          filters={
            <FilterMenu
              value={cycleFilter}
              onValueChange={setCycleFilter}
              options={cycleFilterOptions}
              label="Cycle"
              ariaLabel="Filter groups by academic cycle"
              searchPlaceholder="Search cycles..."
            />
          }
        />
      ) : null}

      {groupsQuery.isLoading ? (
        <TableSkeleton rows={4} />
      ) : groupsQuery.isError ? (
        <ErrorAlert
          error={groupsQuery.error}
          title="Unable to load your groups"
        />
      ) : allGroups.length === 0 ? (
        <div className="border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
          No project groups are currently assigned to you.
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="space-y-2 border border-border-default bg-bg-surface p-6 text-center text-sm text-text-secondary">
          <p>No groups match your current search or filter.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setCycleFilter("ALL");
            }}
            className="rounded-none"
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div
          className={
            filteredGroups.length > 1
              ? "grid grid-cols-1 gap-4 lg:grid-cols-2"
              : "space-y-4"
          }
        >
          {filteredGroups.map((group) => {
            const advisor = getGroupAdvisor(group);

            return (
              <section
                key={group.id}
                className="border border-border-default bg-bg-surface"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-secondary px-4 py-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-text-primary">
                      <SearchHighlight text={group.name} query={search} />
                    </h2>
                    <p className="text-xs text-text-secondary">
                      <SearchHighlight
                        text={group.academicCycle.name}
                        query={search}
                      />
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className="rounded-none border-border-default bg-bg-surface font-medium text-text-primary"
                    >
                      {group.members.length} / 5 members
                    </Badge>
                    <Badge
                      variant="outline"
                      className="rounded-none border-border-default bg-bg-surface font-medium text-text-body"
                    >
                      {advisor
                        ? `Advisor: ${formatPersonName(advisor)}`
                        : "Advisor: Unassigned"}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-4 p-4">
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                      Group Members
                    </h3>
                    <div className="divide-y divide-border-default border border-border-default">
                      {group.members.map((member) => (
                        <div
                          key={member.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
                        >
                          <div>
                            <span className="font-medium text-text-primary">
                              <SearchHighlight
                                text={formatPersonName(member.student.user)}
                                query={search}
                              />
                            </span>
                            {member.student.user.studentId ? (
                              <span className="ml-2 text-xs text-text-secondary">
                                (
                                <SearchHighlight
                                  text={member.student.user.studentId}
                                  query={search}
                                />
                                )
                              </span>
                            ) : null}
                          </div>

                          {member.isLeader ? (
                            <Badge
                              variant="outline"
                              className="rounded-none border-[#48B5E8] bg-[#EAF7FE] font-medium text-[#279FD8]"
                            >
                              Leader
                            </Badge>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>

                  <AdvisorApprovedTitleBlock groupId={group.id} />
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
