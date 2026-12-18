import { prisma } from "../../../lib/index.js";

export const academicCycleRepository = {
  create(data: { name: string; startDate: Date; endDate: Date }) {
    return prisma.academicCycle.create({ data });
  },

  findByName(name: string) {
    return prisma.academicCycle.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
  },

  findById(id: string) {
    return prisma.academicCycle.findUnique({
      where: { id },
      select: { id: true },
    });
  },

  list() {
    return prisma.academicCycle.findMany({
      orderBy: { startDate: "desc" },
    });
  },
};
