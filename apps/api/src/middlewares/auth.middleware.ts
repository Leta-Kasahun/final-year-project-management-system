import type { NextFunction, Request, Response } from "express";
import { appConfig } from "../config/index.js";
import { prisma } from "../lib/prisma.js";
import { ForbiddenError, UnauthorizedError } from "../shared/exceptions/index.js";
import { verifyAccessToken } from "../shared/utils/token.util.js";

function extractAccessToken(req: Request): string | undefined {
  const cookieToken = req.cookies?.[appConfig.jwt.access.cookieName] as
    | string
    | undefined;
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return undefined;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      throw new UnauthorizedError("Authentication token is missing");
    }

    const payload = verifyAccessToken(token);

    if (!payload.sub) {
      throw new UnauthorizedError("Invalid authentication token");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        username: true,
        role: true,
        isActive: true,
        firstLoginSetup: {
          select: { isCompleted: true },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedError("User account no longer exists");
    }

    if (!user.isActive) {
      throw new ForbiddenError("Your account has been deactivated");
    }

    req.user = {
      id: user.id,
      username: user.username,
      role: user.role,
      firstLoginCompleted: user.firstLoginSetup?.isCompleted ?? true,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireFirstLoginComplete(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }

  if (!req.user.firstLoginCompleted) {
    next(
      new ForbiddenError(
        "You must complete first-login setup before accessing this resource",
      ),
    );
    return;
  }

  next();
}
