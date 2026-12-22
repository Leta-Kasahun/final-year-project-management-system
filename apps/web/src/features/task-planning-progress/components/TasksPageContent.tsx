"use client";

import { useState } from "react";
import { Eye, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { USER_ROLES } from "@/constants";
import { useDebounce } from "@/hooks";
import {
  DataPagination,
  ErrorAlert,
  FilterMenu,
  PageHeader,
  RowActionMenu,
  SearchHighlight,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useAuthStore } from "@/stores";
import { useAccessibleTaskGroups, useTasks } from "../hooks";
import type { TaskPriority, TaskStatus } from "../types";
import { TaskCreateDialog } from "./TaskCreateDialog";
import { TaskDetailDialog } from "./TaskDetailDialog";
import { TaskPriorityBadge, TaskStatusBadge } from "./TaskStatusBadges";

const ALL_VALUE = "ALL";

const STATUS_OPTIONS = [
  { value: ALL_VALUE, label: "All Statuses" },
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "BLOCKED", label: "Blocked" },
  { value: "COMPLETED", label: "Completed" },
] as const;

const PRIORITY_OPTIONS = [
  { value: ALL_VALUE, label: "All Priorities" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
] as const;

const OVERDUE_OPTIONS = [
  { value: ALL_VALUE, label: "All Deadlines" },
  { value: "true", label: "Overdue Only" },
  { value: "false", label: "On Track / Completed" },
] as const;

const WEEK_OPTIONS = [
  { value: ALL_VALUE, label: "All Weeks" },
  ...Array.from({ length: 16 }, (_, idx) => ({
    value: String(idx + 1),
    label: `Week ${idx + 1}`,
  })),
] as const;

export function TasksPageContent() {
  const user = useAuthStore((s) => s.user);
  const isStudent = user?.role === USER_ROLES.STUDENT;
  const isAdvisor = user?.role === USER_ROLES.ADVISOR;

  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState(ALL_VALUE);
  const [status, setStatus] = useState(ALL_VALUE);
  const [priority, setPriority] = useState(ALL_VALUE);
  const [overdue, setOverdue] = useState(ALL_VALUE);
  const [reportingWeek, setReportingWeek] = useState(ALL_VALUE);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const groupsQuery = useAccessibleTaskGroups();
  const groups = groupsQuery.data?.data.groups ?? [];

  const tasksQuery = useTasks({
    ...(groupId !== ALL_VALUE ? { groupId } : {}),
    ...(status !== ALL_VALUE ? { status: status as TaskStatus } : {}),
    ...(priority !== ALL_VALUE ? { priority: priority as TaskPriority } : {}),
    ...(overdue !== ALL_VALUE ? { overdue: overdue as "true" | "false" } : {}),
    ...(reportingWeek !== ALL_VALUE
      ? { reportingWeek: Number(reportingWeek) }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    page,
    limit,
  });

  const taskData = tasksQuery.data?.data;
  const tasks = taskData?.items ?? [];
  const hasActiveFilters = Boolean(
    debouncedSearch ||
      groupId !== ALL_VALUE ||
      status !== ALL_VALUE ||
      priority !== ALL_VALUE ||
      overdue !== ALL_VALUE ||
      reportingWeek !== ALL_VALUE,
  );
  const resetFilters = () => {
    setSearch("");
    setGroupId(ALL_VALUE);
    setStatus(ALL_VALUE);
    setPriority(ALL_VALUE);
    setOverdue(ALL_VALUE);
    setReportingWeek(ALL_VALUE);
    setPage(1);
  };
  const groupOptions = [
    { value: ALL_VALUE, label: "All Groups" },
    ...groups.map((g) => ({ value: g.id, label: g.name })),
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Task Planning"
        description="Track reporting-week tasks, deadlines, assignments, and advisor progress feedback."
      />

      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search tasks..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            {groups.length > 1 ? (
              <FilterMenu
                value={groupId}
                onValueChange={(val) => {
                  setGroupId(val);
                  setPage(1);
                }}
                options={groupOptions}
                label="Group"
                ariaLabel="Filter by group"
              />
            ) : null}
            <FilterMenu
              value={status}
              onValueChange={(val) => {
                setStatus(val);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
              label="Status"
              ariaLabel="Filter by status"
            />
            <FilterMenu
              value={priority}
              onValueChange={(val) => {
                setPriority(val);
                setPage(1);
              }}
              options={PRIORITY_OPTIONS}
              label="Priority"
              ariaLabel="Filter by priority"
            />
            <FilterMenu
              value={overdue}
              onValueChange={(val) => {
                setOverdue(val);
                setPage(1);
              }}
              options={OVERDUE_OPTIONS}
              label="Deadline"
              ariaLabel="Filter by deadline"
            />
            <FilterMenu
              value={reportingWeek}
              onValueChange={(val) => {
                setReportingWeek(val);
                setPage(1);
              }}
              options={WEEK_OPTIONS}
              label="Week"
              ariaLabel="Filter by reporting week"
            />
          </div>
        }
        actions={
          isStudent ? (
            <Button
              type="button"
              disabled={groups.length === 0}
              onClick={() => setCreateOpen(true)}
              className="h-10 rounded-none bg-[#48B5E8] px-4 text-white hover:bg-[#279FD8] cursor-pointer"
            >
              <Plus className="size-4" />
              <span>Create Task</span>
            </Button>
          ) : undefined
        }
      />

      {tasksQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : tasksQuery.error ? (
        <ErrorAlert error={tasksQuery.error} title="Unable to load tasks" />
      ) : (
        <div className="border border-[#E2E8F0] bg-white">
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                <TableHead className="font-semibold text-[#0F172A]">
                  Task
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Group
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Week
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Assignees
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Priority
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Deadline
                </TableHead>
                <TableHead className="w-16 text-right font-semibold text-[#0F172A]">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-10 text-center text-sm text-[#64748B]"
                  >
                    {hasActiveFilters ? (
                      <div className="space-y-2">
                        <p>No tasks match your current search or filter.</p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={resetFilters}
                          className="rounded-none"
                        >
                          Clear filters
                        </Button>
                      </div>
                    ) : (
                      "No tasks found."
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                tasks.map((task) => (
                  <TableRow
                    key={task.id}
                    className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                  >
                    <TableCell className="font-medium text-[#0F172A]">
                      <div className="max-w-[14rem] truncate" title={task.title}>
                        <SearchHighlight
                          text={task.title}
                          query={debouncedSearch}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[10rem] truncate"
                        title={task.groupName}
                      >
                        {task.groupName}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-[#334155]">
                      Week {task.reportingWeek}
                    </TableCell>
                    <TableCell className="text-[#334155]">
                      <div
                        className="max-w-[14rem] truncate"
                        title={
                          task.assignments.length === 0
                            ? "Unassigned"
                            : task.assignments
                                .map(
                                  (a) =>
                                    `${a.student.firstName} ${a.student.lastName}`,
                                )
                                .join(", ")
                        }
                      >
                        {task.assignments.length === 0
                          ? "Unassigned"
                          : task.assignments
                              .map(
                                (a) =>
                                  `${a.student.firstName} ${a.student.lastName}`,
                              )
                              .join(", ")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <TaskPriorityBadge priority={task.priority} />
                    </TableCell>
                    <TableCell>
                      <TaskStatusBadge
                        status={task.status}
                        isOverdue={task.isOverdue}
                      />
                    </TableCell>
                    <TableCell className="text-sm text-[#64748B]">
                      {formatDisplayDate(task.deadline) || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <RowActionMenu
                        ariaLabel={`Actions for ${task.title}`}
                        items={[
                          {
                            label: "View Details",
                            icon: <Eye className="size-4" />,
                            onClick: () => setSelectedTaskId(task.id),
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {taskData?.pagination ? (
            <DataPagination
              pagination={taskData.pagination}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
              label="tasks"
            />
          ) : null}
        </div>
      )}

      <TaskCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        groups={groups}
      />

      <TaskDetailDialog
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
        groups={groups}
        isStudent={isStudent}
        isAdvisor={isAdvisor}
      />
    </div>
  );
}
