import { Router } from "express";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  requireFirstLoginComplete,
  validate,
} from "../../../middlewares/index.js";
import { academicController } from "../controllers/index.js";
import {
  addMemberSchema,
  assignAdvisorSchema,
  createCycleSchema,
  createGroupSchema,
  cycleIdSchema,
  groupIdSchema,
  listGroupsSchema,
  listRegistrationsSchema,
  memberIdSchema,
  registerStudentSchema,
  updateCycleSchema,
} from "../schemas/index.js";

export const academicRouter = Router();

academicRouter.use(authenticate, requireFirstLoginComplete);

const departmentHead = authorize(UserRole.DEPARTMENT_HEAD);

academicRouter.get("/cycles", academicController.listCycles);
academicRouter.post(
  "/cycles",
  departmentHead,
  validate({ body: createCycleSchema }),
  academicController.createCycle,
);
academicRouter.patch(
  "/cycles/:id",
  departmentHead,
  validate({ params: cycleIdSchema, body: updateCycleSchema }),
  academicController.updateCycle,
);
academicRouter.delete(
  "/cycles/:id",
  departmentHead,
  validate({ params: cycleIdSchema }),
  academicController.deleteCycle,
);

academicRouter.get(
  "/registrations",
  departmentHead,
  validate({ query: listRegistrationsSchema }),
  academicController.listRegistrations,
);
academicRouter.post(
  "/registrations",
  departmentHead,
  validate({ body: registerStudentSchema }),
  academicController.registerStudent,
);

academicRouter.get(
  "/groups",
  authorize(
    UserRole.DEPARTMENT_HEAD,
    UserRole.STUDENT,
    UserRole.ADVISOR,
  ),
  validate({ query: listGroupsSchema }),
  academicController.listGroups,
);

academicRouter.post(
  "/groups",
  departmentHead,
  validate({ body: createGroupSchema }),
  academicController.createGroup,
);

academicRouter.post(
  "/groups/:id/members",
  departmentHead,
  validate({ params: groupIdSchema, body: addMemberSchema }),
  academicController.addMember,
);

academicRouter.delete(
  "/members/:memberId",
  departmentHead,
  validate({ params: memberIdSchema }),
  academicController.removeMember,
);

academicRouter.patch(
  "/groups/:id/members/:memberId/leader",
  departmentHead,
  validate({ params: groupIdSchema.merge(memberIdSchema) }),
  academicController.setLeader,
);

academicRouter.put(
  "/groups/:id/advisor",
  departmentHead,
  validate({ params: groupIdSchema, body: assignAdvisorSchema }),
  academicController.assignAdvisor,
);