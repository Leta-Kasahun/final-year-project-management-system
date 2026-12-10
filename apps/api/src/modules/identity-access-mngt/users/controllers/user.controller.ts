import type { Request, Response } from "express";
import { UnauthorizedError, asyncHandler } from "../../../../shared/index.js";
import { listUsersQuerySchema } from "../schemas/index.js";
import { userSecurityService, userService } from "../services/index.js";
import type {
  CreateUserInput,
  UpdateUserInput,
  UserRequestContext,
} from "../types/index.js";

function extractContext(req: Request): UserRequestContext {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return {
    actorId: req.user.id,
    actorRole: req.user.role,
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  };
}

export const userController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const query = listUsersQuerySchema.parse(req.query);
    const result = await userService.listUsers(query);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.getUserById(req.params.id as string);
    res.status(200).json({ success: true, data: { user } });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const result = await userService.createUser(req.body as CreateUserInput, ctx);
    res.status(201).json({
      success: true,
      message: "User account created",
      data: result,
    });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const user = await userService.updateUser(
      req.params.id as string,
      req.body as UpdateUserInput,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "User updated",
      data: { user },
    });
  }),

  updateStatus: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const { isActive } = req.body as { isActive: boolean };
    const user = await userSecurityService.updateUserStatus(
      req.params.id as string,
      isActive,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: isActive ? "User activated" : "User deactivated",
      data: { user },
    });
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const ctx = extractContext(req);
    const result = await userSecurityService.resetUserPassword(
      req.params.id as string,
      ctx,
    );
    res.status(200).json({
      success: true,
      message: "Password reset successfully",
      data: result,
    });
  }),
};
