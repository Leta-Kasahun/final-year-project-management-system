"use client";

import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ComingSoonCard,
  DashboardSkeleton,
  ErrorAlert,
  FilterMenu,
  SearchHighlight,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useTasksController } from "../hooks";
import {
  TASK_OVERDUE_FILTER_OPTIONS,
  TASK_PRIORITY_FILTER_OPTIONS,
  TASK_STATUS_FILTER_OPTIONS,
  TASK_WEEK_FILTER_OPTIONS,
} from "../utils/task-ui.util";
import { TaskCreateDialog } from "./TaskCreateDialog";
import { TaskDetailDialog } from "./TaskDetailDialog";
import { TaskPriorityBadge, TaskStatusBadge } from "./TaskStatusBadges";

export function TasksPageContent() {
  const ctrl = useTasksController();

  if (!ctrl.user) {
    return <DashboardSkeleton />;
  }

  if (!ctrl.isAllowed) {
    return (
      <ComingSoonCard
        title="Access Restricted"
        description="Task planning is only available to students, advisors, and the Department Head."
      />
    );
  }

  const taskData = ctrl.taskData;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-h1">Task Planning</h1>
        <p className="text-body">
          {ctrl.isStudent
            ? "Plan project tasks by reporting week, assign teammates, and post progress updates."
            : ctrl.isAdvisor
              ? "Monitor assigned groups' weekly tasks, overdue items, and provide advisor feedback."
              : "Track project tasks, progress updates, and deadlines across all groups."}
        </p>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search tasks..."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            {ctrl.groups.length > 1 ? (
              <FilterMenu
                value={ctrl.groupId}
                onValueChange={ctrl.setGroupId}
                options={ctrl.groupFilterOptions}
                label="Group"
                ariaLabel="Filter by group"
                searchPlaceholder="Search groups..."
              />
            ) : null}
            <FilterMenu
              value={ctrl.status}
              onValueChange={ctrl.setStatus}
              options={TASK_STATUS_FILTER_OPTIONS}
              label="Status"
              ariaLabel="Filter by status"
              searchPlaceholder="Filter status..."
            />
            <FilterMenu
              value={ctrl.priority}
              onValueChange={ctrl.setPriority}
              options={TASK_PRIORITY_FILTER_OPTIONS}
              label="Priority"
              ariaLabel="Filter by priority"
              searchPlaceholder="Filter priority..."
            />
            <FilterMenu
              value={ctrl.overdue}
              onValueChange={ctrl.setOverdue}
              options={TASK_OVERDUE_FILTER_OPTIONS}
              label="Deadline"
              ariaLabel="Filter by deadline"
              searchPlaceholder="Filter deadline..."
            />
            <FilterMenu
              value={ctrl.reportingWeek}
              onValueChange={ctrl.setReportingWeek}
              options={TASK_WEEK_FILTER_OPTIONS}
              label="Week"
              ariaLabel="Filter by reporting week"
              searchPlaceholder="Search week..."
            />
          </div>
        }
        actions={
          ctrl.isStudent ? (
            <Button
              type="button"
              disabled={ctrl.groups.length === 0}
              onClick={() => ctrl.setCreateOpen(true)}
              className="h-10 cursor-pointer rounded-none bg-brand-primary px-4 text-white hover:bg-brand-hover"
            >
              <Plus className="size-4" />
              <span>New Task</span>
            </Button>
          ) : undefined
        }
      />

      {ctrl.tasksQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : ctrl.tasksQuery.error ? (
        <ErrorAlert error={ctrl.tasksQuery.error} title="Unable to load tasks" />
      ) : (
        <div className="border border-border-default bg-bg-surface">
          <Table>
            <TableHeader>
              <TableRow className="border-border-default bg-secondary hover:bg-secondary">
                <TableHead className="font-semibold text-text-primary">
                  Task
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Week
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Assignees
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Priority
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-text-primary">
                  Deadline
                </TableHead>
                <TableHead className="text-right font-semibold text-text-primary">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!taskData || taskData.items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-sm text-text-secondary"
                  >
                    {ctrl.hasActiveFilters ? (
                      <div className="space-y-2">
                        <p>No tasks match your current search or filters.</p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={ctrl.resetFilters}
                          className="rounded-none"
                        >
                          Clear filters
                        </Button>
                      </div>
                    ) : ctrl.isStudent && ctrl.groups.length === 0 ? (
                      "You must belong to an active project group before creating tasks."
                    ) : (
                      "No project tasks created yet."
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                taskData.items.map((task) => (
                  <TableRow
                    key={task.id}
                    className="border-border-default hover:bg-bg-hover"
                  >
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-text-primary">
                          <SearchHighlight
                            text={task.title}
                            query={ctrl.debouncedSearch}
                          />
                        </span>
                        {task.latestPercentage !== null ? (
                          <Badge
                            variant="outline"
                            className="rounded-none border-border-default bg-bg-main text-xs font-medium text-text-secondary"
                          >
                            {task.latestPercentage}%
                          </Badge>
                        ) : null}
                      </div>
                      <span className="text-xs text-text-secondary">
                        {task.groupName}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-text-body">
                      Week {task.reportingWeek}
                    </TableCell>
                    <TableCell className="max-w-xs text-xs text-text-body">
                      {task.assignments.length === 0 ? (
                        <span className="text-text-secondary">Unassigned</span>
                      ) : (
                        task.assignments
                          .map(
                            (a) =>
                              `${a.student.firstName} ${a.student.lastName}`,
                          )
                          .join(", ")
                      )}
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
                    <TableCell className="text-sm text-text-secondary">
                      {formatDisplayDate(task.deadline)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant={ctrl.isAdvisor ? "default" : "outline"}
                        size="sm"
                        onClick={() => ctrl.setSelectedTaskId(task.id)}
                        className={
                          ctrl.isAdvisor
                            ? "h-8 cursor-pointer rounded-none bg-brand-primary px-3 text-white hover:bg-brand-hover"
                            : "h-8 cursor-pointer rounded-none border-border-default px-3 text-text-primary hover:bg-bg-hover"
                        }
                      >
                        {ctrl.isStudent
                          ? "Manage"
                          : ctrl.isAdvisor
                            ? "Review"
                            : "Details"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {taskData && taskData.pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-border-default px-4 py-3 text-sm text-text-secondary">
              <span>
                Page {taskData.pagination.page} of{" "}
                {taskData.pagination.totalPages} ({taskData.pagination.total}{" "}
                total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={ctrl.page <= 1}
                  onClick={() => ctrl.setPage(ctrl.page - 1)}
                  className="cursor-pointer rounded-none border-border-default text-text-primary"
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={ctrl.page >= taskData.pagination.totalPages}
                  onClick={() => ctrl.setPage(ctrl.page + 1)}
                  className="cursor-pointer rounded-none border-border-default text-text-primary"
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <TaskCreateDialog
        open={ctrl.createOpen}
        onOpenChange={ctrl.setCreateOpen}
        groups={ctrl.groups}
      />

      <TaskDetailDialog
        key={ctrl.selectedTaskId ?? "closed"}
        taskId={ctrl.selectedTaskId}
        onClose={() => ctrl.setSelectedTaskId(null)}
        groups={ctrl.groups}
        isStudent={ctrl.isStudent}
        isAdvisor={ctrl.isAdvisor}
      />
    </div>
  );
}
