import type { UserRole } from "../../generated/prisma/client.js";

export interface AuthenticatedUser {
  id: string;
  username: string;
  role: UserRole;
  firstLoginCompleted: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
