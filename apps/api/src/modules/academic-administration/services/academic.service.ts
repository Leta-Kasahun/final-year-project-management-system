import { academicCycleService } from "./academic-cycle.service.js";
import { advisorAssignmentService } from "./advisor-assignment.service.js";
import { projectGroupService } from "./project-group.service.js";
import { studentRegistrationService } from "./student-registration.service.js";

export const academicService = {
  createCycle: academicCycleService.create,
  listCycles: academicCycleService.list,
  registerStudent: studentRegistrationService.register,
  createGroup: projectGroupService.create,
  addMember: projectGroupService.addMember,
  removeMember: projectGroupService.removeMember,
  setLeader: projectGroupService.setLeader,
  assignAdvisor: advisorAssignmentService.assign,
  listGroups: projectGroupService.list,
};
