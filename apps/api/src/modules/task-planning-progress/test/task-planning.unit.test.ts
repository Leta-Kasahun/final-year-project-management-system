import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  TaskPriority,
  TaskProgressType,
  TaskStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/index.js";
import {
  createTaskBodySchema,
  listTasksQuerySchema,
  updateTaskBodySchema,
} from "../schemas/index.js";
import { mapTaskSummary } from "../services/task-mapper.js";
import { taskService } from "../services/task.service.js";
import { taskQueryRepository, taskMutationRepository } from "../repository/index.js";

const GROUP_ID = "11111111-1111-4111-8111-111111111111";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_MEMBER_ID = "33333333-3333-4333-8333-333333333333";
const STUDENT_USER_ID = "44444444-4444-4444-8444-444444444444";
const ADVISOR_USER_ID = "55555555-5555-4555-8555-555555555555";
const TASK_ID = "66666666-6666-4666-8666-666666666666";

describe("Module 6: Task Planning & Progress", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("Zod schemas", () => {
    it("validates a valid create task payload", () => {
      const parsed = createTaskBodySchema.safeParse({
        groupId: GROUP_ID,
        title: "Design ER diagram",
        description: "Finalize entity relationships for module 6",
        reportingWeek: 3,
        deadline: "2026-12-20T12:00:00.000Z",
        priority: TaskPriority.HIGH,
        assigneeMemberIds: [MEMBER_ID],
      });
      expect(parsed.success).toBe(true);
    });

    it("rejects empty update task body", () => {
      const parsed = updateTaskBodySchema.safeParse({});
      expect(parsed.success).toBe(false);
    });

    it("applies default pagination in listTasksQuerySchema", () => {
      const parsed = listTasksQuerySchema.parse({});
      expect(parsed.page).toBe(1);
      expect(parsed.limit).toBe(20);
    });
  });

  describe("mapTaskSummary", () => {
    const baseRecord = {
      id: TASK_ID,
      groupId: GROUP_ID,
      title: "Implement API",
      description: "Build endpoints",
      reportingWeek: 2,
      deadline: new Date("2026-12-10T12:00:00.000Z"),
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.IN_PROGRESS,
      createdAt: new Date("2026-12-01T10:00:00.000Z"),
      updatedAt: new Date("2026-12-02T10:00:00.000Z"),
      group: { id: GROUP_ID, name: "Group A" },
      createdBy: {
        id: STUDENT_USER_ID,
        firstName: "Kura",
        lastName: "Lema",
        username: "kura",
        studentId: "UGR/0001/15",
      },
      assignments: [],
      progress: [{ id: "p1", percentage: 60 }],
    };

    it("marks non-completed past-deadline task as overdue", () => {
      const mapped = mapTaskSummary(
        baseRecord,
        new Date("2026-12-12T12:00:00.000Z"),
      );
      expect(mapped.isOverdue).toBe(true);
      expect(mapped.latestPercentage).toBe(60);
    });

    it("never marks completed task as overdue", () => {
      const mapped = mapTaskSummary(
        { ...baseRecord, status: TaskStatus.COMPLETED },
        new Date("2026-12-12T12:00:00.000Z"),
      );
      expect(mapped.isOverdue).toBe(false);
    });
  });

  describe("taskService access & validation", () => {
    const studentCtx = {
      actorId: STUDENT_USER_ID,
      actorRole: UserRole.STUDENT,
      ipAddress: null,
      userAgent: null,
    };

    const advisorCtx = {
      actorId: ADVISOR_USER_ID,
      actorRole: UserRole.ADVISOR,
      ipAddress: null,
      userAgent: null,
    };

    it("blocks non-group-members from creating tasks", async () => {
      vi.spyOn(taskQueryRepository, "findGroupAccessContext").mockResolvedValue({
        id: GROUP_ID,
        name: "Group A",
        isActive: true,
        members: [{ id: OTHER_MEMBER_ID, student: { userId: "other-user" } }],
        advisorAssignments: [],
      });

      await expect(
        taskService.createTask(
          {
            groupId: GROUP_ID,
            title: "Task 1",
            description: "Desc",
            reportingWeek: 1,
            deadline: "2026-12-20T12:00:00.000Z",
            priority: TaskPriority.MEDIUM,
          },
          studentCtx,
        ),
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it("rejects assigning a member who is not in the group", async () => {
      vi.spyOn(taskQueryRepository, "findGroupAccessContext").mockResolvedValue({
        id: GROUP_ID,
        name: "Group A",
        isActive: true,
        members: [{ id: MEMBER_ID, student: { userId: STUDENT_USER_ID } }],
        advisorAssignments: [],
      });

      await expect(
        taskService.createTask(
          {
            groupId: GROUP_ID,
            title: "Task 1",
            description: "Desc",
            reportingWeek: 1,
            deadline: "2026-12-20T12:00:00.000Z",
            priority: TaskPriority.MEDIUM,
            assigneeMemberIds: [OTHER_MEMBER_ID],
          },
          studentCtx,
        ),
      ).rejects.toBeInstanceOf(BadRequestError);
    });

    it("allows assigned advisor to add feedback", async () => {
      vi.spyOn(taskQueryRepository, "findTaskForUpdate").mockResolvedValue({
        id: TASK_ID,
        groupId: GROUP_ID,
        title: "Task 1",
        description: "Desc",
        reportingWeek: 1,
        deadline: new Date("2026-12-20T12:00:00.000Z"),
        priority: TaskPriority.MEDIUM,
        status: TaskStatus.IN_PROGRESS,
      });

      vi.spyOn(taskQueryRepository, "findGroupAccessContext").mockResolvedValue({
        id: GROUP_ID,
        name: "Group A",
        isActive: true,
        members: [],
        advisorAssignments: [
          { id: "adv-1", advisor: { userId: ADVISOR_USER_ID } },
        ],
      });

      const addSpy = vi
        .spyOn(taskMutationRepository, "addProgressEntry")
        .mockResolvedValue({
          id: TASK_ID,
          groupId: GROUP_ID,
          title: "Task 1",
          description: "Desc",
          reportingWeek: 1,
          deadline: new Date("2026-12-20T12:00:00.000Z"),
          priority: TaskPriority.MEDIUM,
          status: TaskStatus.IN_PROGRESS,
          createdAt: new Date(),
          updatedAt: new Date(),
          group: { id: GROUP_ID, name: "Group A" },
          createdBy: {
            id: STUDENT_USER_ID,
            firstName: "Kura",
            lastName: "Lema",
            username: "kura",
            studentId: "UGR/0001/15",
          },
          assignments: [],
          progress: [
            {
              id: "prog-1",
              type: TaskProgressType.ADVISOR_FEEDBACK,
              content: "Good progress",
              percentage: null,
              createdAt: new Date(),
              author: {
                id: ADVISOR_USER_ID,
                firstName: "Henok",
                lastName: "Kebede",
                username: "henok",
                studentId: null,
                role: UserRole.ADVISOR,
              },
            },
          ],
          history: [],
        });

      const result = await taskService.addAdvisorFeedback(
        TASK_ID,
        { content: "Good progress" },
        advisorCtx,
      );

      expect(addSpy).toHaveBeenCalledOnce();
      expect(result.progress).toHaveLength(1);
      expect(result.progress[0]?.type).toBe(TaskProgressType.ADVISOR_FEEDBACK);
    });

    it("throws NotFoundError when task does not exist", async () => {
      vi.spyOn(taskQueryRepository, "findTaskById").mockResolvedValue(null);
      await expect(
        taskService.getTaskById(TASK_ID, studentCtx),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
