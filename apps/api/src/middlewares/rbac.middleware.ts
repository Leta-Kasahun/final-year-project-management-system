import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../generated/prisma/client.js";
import { ForbiddenError, UnauthorizedError } from "../shared/exceptions/index.js";

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError());
      return;
    }

    next();
  };
}

export function authorizeSelfOrRoles(
  paramName = "id",
  ...allowedRoles: UserRole[]
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }

    const targetId = req.params[paramName];
    const isSelf = typeof targetId === "string" && targetId === req.user.id;

    if (!isSelf && !allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError());
      return;
    }

    next();
  };
}
