import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  emitDomainEvent,
} from "../../../shared/index.js";
import { academicCycleRepository } from "../repository/academic-cycle.repository.js";
import { projectGroupRepository } from "../repository/project-group.repository.js";
import { studentRegistrationRepository } from "../repository/student-registration.repository.js";
import type { CreateGroupInput } from "../schemas/index.js";
import type { AcademicListFilters } from "../types/index.js";

export const projectGroupService = {
  async create(input: CreateGroupInput) {
    const cycle = await academicCycleRepository.findById(input.cycleId);
    if (!cycle) throw new NotFoundError("Academic cycle not found");

    if (new Set(input.studentUserIds).size !== input.studentUserIds.length) {
      throw new BadRequestError("A student cannot be added more than once");
    }
    if (input.studentUserIds.length < 3 || input.studentUserIds.length > 5) {
      throw new BadRequestError(
        "A project group must contain between 3 and 5 students",
      );
    }

    const students = await studentRegistrationRepository.findStudentProfiles(
      input.studentUserIds,
    );
    if (students.length !== input.studentUserIds.length) {
      throw new NotFoundError("One or more student profiles were not found");
    }

    for (const student of students) {
      const registration = await studentRegistrationRepository.find(
        student.id,
        input.cycleId,
      );
      if (!registration) {
        throw new BadRequestError(
          "Every group member must be registered in the selected academic cycle",
        );
      }
    }

    const studentIds = students.map((student) => student.id);
    const activeMemberships =
      await projectGroupRepository.findActiveMembershipsForStudents(studentIds);
    if (activeMemberships.length > 0) {
      const conflict = activeMemberships[0]!;
      throw new ConflictError(
        `${conflict.student.user.firstName} ${conflict.student.user.lastName} is already an active member of group "${conflict.group.name}". A student can belong to only one group.`,
      );
    }

    const created = await projectGroupRepository.create({
      name: input.name,
      cycleId: input.cycleId,
      studentIds,
    });
    if ("status" in created) {
      throw new ConflictError(
        `${created.studentName} is already an active member of group "${created.groupName}". A student can belong to only one group.`,
      );
    }
    for (const studentUserId of input.studentUserIds) {
      emitDomainEvent("group:member-added", {
        groupId: created.id,
        groupName: created.name,
        studentUserId,
      });
    }
    return created;
  },

  async addMember(groupId: string, studentUserId: string) {
    const group = await projectGroupRepository.findById(groupId);
    if (!group) throw new NotFoundError("Group not found");

    const [student] =
      await studentRegistrationRepository.findStudentProfiles([studentUserId]);
    if (!student) throw new NotFoundError("Student profile not found");

    const existing = await projectGroupRepository.findActiveMember(
      groupId,
      student.id,
    );
    if (existing) {
      throw new ConflictError("Student is already an active member of this group");
    }

    const existingAnywhere =
      await projectGroupRepository.findActiveMembershipsForStudents([
        student.id,
      ]);
    const otherGroup = existingAnywhere.find((m) => m.groupId !== groupId);
    if (otherGroup) {
      throw new ConflictError(
        `Student is already an active member of group "${otherGroup.group.name}". A student can belong to only one group.`,
      );
    }

    const registration = await studentRegistrationRepository.find(
      student.id,
      group.academicCycleId,
    );
    if (!registration) {
      throw new BadRequestError(
        "Student is not registered in this academic cycle",
      );
    }

    const member = await projectGroupRepository.addMember(
      groupId,
      student.id,
      group.academicCycleId,
    );
    if (member && "status" in member) {
      if (member.status === "already_grouped") {
        throw new ConflictError(
          `Student is already an active member of group "${member.groupName}". A student can belong to only one group.`,
        );
      }
      throw new ConflictError("Student is already an active member of this group");
    }
    if (!member) {
      throw new BadRequestError(
        "A project group cannot have more than 5 active members",
      );
    }
    emitDomainEvent("group:member-added", {
      groupId,
      groupName: group.name,
      studentUserId,
    });
    return member;
  },

  async removeMember(memberId: string) {
    const member = await projectGroupRepository.findMember(memberId);
    if (!member || member.leftAt) {
      throw new NotFoundError("Active group membership not found");
    }

    const updated = await projectGroupRepository.leaveMember(
      memberId,
      member.groupId,
    );
    if (!updated) {
      throw new BadRequestError(
        "Membership changed or the group must retain at least 3 active members",
      );
    }
    return updated;
  },

  async setLeader(groupId: string, memberId: string) {
    const group = await projectGroupRepository.findById(groupId);
    if (!group) throw new NotFoundError("Group not found");

    const member = await projectGroupRepository.findMember(memberId);
    if (!member || member.groupId !== groupId || member.leftAt !== null) {
      throw new BadRequestError(
        "The selected student is not an active group member",
      );
    }

    return projectGroupRepository.setLeader(
      groupId,
      memberId,
      group.academicCycleId,
    );
  },

  list(filters: AcademicListFilters) {
    if (filters.role === "STUDENT") {
      return projectGroupRepository.list({
        ...(filters.cycleId ? { cycleId: filters.cycleId } : {}),
        studentUserId: filters.userId,
      });
    }
    if (filters.role === "ADVISOR") {
      return projectGroupRepository.list({
        ...(filters.cycleId ? { cycleId: filters.cycleId } : {}),
        advisorUserId: filters.userId,
      });
    }
    return projectGroupRepository.list(
      filters.cycleId ? { cycleId: filters.cycleId } : {},
    );
  },
};
