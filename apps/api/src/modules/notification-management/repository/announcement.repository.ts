import type { UserRole } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { BadRequestError, NotFoundError } from "../../../shared/index.js";
import type { CreateAnnouncementInput } from "../types/notification.types.js";

export const announcementRepository = {
  async create(input: CreateAnnouncementInput) {
    const publishNow = input.status === "PUBLISHED";

    return prisma.announcement.create({
      data: {
        authorId: input.authorId,
        title: input.title,
        content: input.content,
        targetRoles: input.targetRoles ?? [],
        status: input.status ?? "DRAFT",
        publishedAt: publishNow ? new Date() : null,
        expiresAt: input.expiresAt ?? null,
      },
    });
  },

  async publish(id: string) {
    const result = await prisma.announcement.updateMany({
      where: {
        id,
        status: "DRAFT",
      },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });

    if (result.count === 0) {
      const existing = await prisma.announcement.findUnique({
        where: { id },
        select: { id: true },
      });

      if (!existing) {
        throw new NotFoundError("Announcement not found");
      }

      throw new BadRequestError("Only draft announcements can be published");
    }

    return prisma.announcement.findUniqueOrThrow({
      where: { id },
    });
  },

  async findPublishedForRole(role: UserRole) {
    const now = new Date();

    return prisma.announcement.findMany({
      where: {
        status: "PUBLISHED",
        publishedAt: { lte: now },
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
        AND: [
          {
            OR: [
              { targetRoles: { isEmpty: true } },
              { targetRoles: { has: role } },
            ],
          },
        ],
      },
      orderBy: { publishedAt: "desc" },
    });
  },

  async findByAuthor(authorId: string) {
    return prisma.announcement.findMany({
      where: { authorId },
      orderBy: { createdAt: "desc" },
    });
  },
};
