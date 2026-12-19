import { NotFoundError, emitDomainEvent } from "../../../shared/index.js";
import { advisorAssignmentRepository } from "../repository/advisor-assignment.repository.js";
import { projectGroupRepository } from "../repository/project-group.repository.js";

export const advisorAssignmentService = {
  async assign(groupId: string, advisorUserId: string) {
    const group = await projectGroupRepository.findById(groupId);
    if (!group) throw new NotFoundError("Group not found");

    const advisor = await advisorAssignmentRepository.findAdvisor(advisorUserId);
    if (!advisor) throw new NotFoundError("Advisor profile not found");

    const assignment = await advisorAssignmentRepository.assign(groupId, advisor.id);
    emitDomainEvent("group:advisor-assigned", {
      groupId,
      groupName: group.name,
      advisorUserId,
    });
    return assignment;
  },
};
