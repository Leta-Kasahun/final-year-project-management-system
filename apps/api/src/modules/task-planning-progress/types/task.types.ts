import type { UserRole } from "../../../generated/prisma/client.js";

export interface TaskActorContext {
  actorId: string;
  actorRole: UserRole;
  ipAddress: string | undefined;
  userAgent: string | undefined;
}