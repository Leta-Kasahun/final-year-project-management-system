import { Router } from "express";
import { UserRole } from "../../../../generated/prisma/client.js";
import {
  authenticate,
  authorize,
  authorizeSelfOrRoles,
  requireFirstLoginComplete,
  validate,
} from "../../../../middlewares/index.js";
import { userController } from "../controllers/index.js";
import {
  createUserBodySchema,
  listUsersQuerySchema,
  updateUserBodySchema,
  updateUserStatusBodySchema,
  userIdParamsSchema,
} from "../schemas/index.js";

export const userRouter = Router();

userRouter.use(authenticate, requireFirstLoginComplete);

userRouter.get(
  "/",
  authorize(UserRole.SUPER_ADMIN, UserRole.DEPARTMENT_HEAD),
  validate({ query: listUsersQuerySchema }),
  userController.list,
);

userRouter.get(
  "/:id",
  validate({ params: userIdParamsSchema }),
  authorizeSelfOrRoles("id", UserRole.SUPER_ADMIN, UserRole.DEPARTMENT_HEAD),
  userController.getById,
);

userRouter.post(
  "/",
  authorize(UserRole.SUPER_ADMIN),
  validate({ body: createUserBodySchema }),
  userController.create,
);

userRouter.patch(
  "/:id",
  authorize(UserRole.SUPER_ADMIN),
  validate({ params: userIdParamsSchema, body: updateUserBodySchema }),
  userController.update,
);

userRouter.patch(
  "/:id/status",
  authorize(UserRole.SUPER_ADMIN),
  validate({ params: userIdParamsSchema, body: updateUserStatusBodySchema }),
  userController.updateStatus,
);

userRouter.post(
  "/:id/reset-password",
  authorize(UserRole.SUPER_ADMIN, UserRole.DEPARTMENT_HEAD),
  validate({ params: userIdParamsSchema }),
  userController.resetPassword,
);
