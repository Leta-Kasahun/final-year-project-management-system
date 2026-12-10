import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../../shared/index.js";
import { academicRepository } from "../repository/index.js";
import type {
  CreateCycleInput,
  CreateGroupInput,
  RegisterStudentInput,
} from "../schemas/index.js";

export const academicService = {
  createCycle(input: CreateCycleInput) {
    return academicRepository.createCycle(input);
  },

  listCycles() {
    return academicRepository.listCycles();
  },

  async registerStudent(input: RegisterStudentInput) {
    const [student] = await academicRepository.findStudentProfiles([
      input.studentUserId,
    ]);

    if (!student) throw new NotFoundError("Student profile not found");

    const existing = await academicRepository.findRegistration(
      student.id,
      input.cycleId,
    );

    if (existing) {
      throw new ConflictError("Student is already registered in this cycle");
    }

    return academicRepository.registerStudent(student.id, input.cycleId);
  },

  async createGroup(input: CreateGroupInput) {
    const students = await academicRepository.findStudentProfiles(
      input.studentUserIds,
    );

    if (students.length !== input.studentUserIds.length) {
      throw new NotFoundError("One or more student profiles were not found");
    }

    for (const student of students) {
      const registration = await academicRepository.findRegistration(
        student.id,
        input.cycleId,
      );

      if (!registration) {
        throw new BadRequestError(
          "Every group member must be registered in the selected academic cycle",
        );
      }
    }

    return academicRepository.createGroup({
      name: input.name,
      cycleId: input.cycleId,
      studentIds: students.map((student) => student.id),
    });
  },

  async addMember(groupId: string, studentUserId: string) {
    const group = await academicRepository.findGroup(groupId);
    if (!group) throw new NotFoundError("Group not found");

    const [student] = await academicRepository.findStudentProfiles([
      studentUserId,
    ]);
    if (!student) throw new NotFoundError("Student profile not found");

    const registration = await academicRepository.findRegistration(
      student.id,
      group.academicCycleId,
    );
    if (!registration) {
      throw new BadRequestError(
        "Student is not registered in this academic cycle",
      );
    }

    const member = await academicRepository.addMember(
  groupId,
  student.id,
  group.academicCycleId,
);

if (!member) {
  throw new BadRequestError(
    "A project group cannot have more than 5 active members",
  );
}

return member;
  },

  async removeMember(memberId: string) {
    const member = await academicRepository.findMember(memberId);
    if (!member || member.leftAt) {
      throw new NotFoundError("Active group membership not found");
    }

   const updated = await academicRepository.leaveMember(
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
    const group = await academicRepository.findGroup(groupId);
    if (!group) throw new NotFoundError("Group not found");

    const member = await academicRepository.findMember(memberId);
    if (
      !member ||
      member.groupId !== groupId ||
      member.leftAt !== null
    ) {
      throw new BadRequestError("The selected student is not an active group member");
    }

    return academicRepository.setLeader(
      groupId,
      memberId,
      group.academicCycleId,
    );
  },

  async assignAdvisor(groupId: string, advisorUserId: string) {
    const group = await academicRepository.findGroup(groupId);
    if (!group) throw new NotFoundError("Group not found");

    const advisor = await academicRepository.findAdvisor(advisorUserId);
    if (!advisor) throw new NotFoundError("Advisor profile not found");

    return academicRepository.assignAdvisor(groupId, advisor.id);
  },

  async listGroups(filters: {
    cycleId?: string;
    userId: string;
    role: string;
  }) {
    if (filters.role === "STUDENT") {
      return academicRepository.listGroups({
        ...(filters.cycleId ? { cycleId: filters.cycleId } : {}),
        studentUserId: filters.userId,
      });
    }

    if (filters.role === "ADVISOR") {
      return academicRepository.listGroups({
        ...(filters.cycleId ? { cycleId: filters.cycleId } : {}),
        advisorUserId: filters.userId,
      });
    }

    return academicRepository.listGroups(
      filters.cycleId ? { cycleId: filters.cycleId } : {},
    );
  },
};