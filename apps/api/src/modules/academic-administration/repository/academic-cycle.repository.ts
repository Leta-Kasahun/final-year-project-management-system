import { prisma } from "../../../lib/index.js";

const cycleListInclude = {
  _count: {
    select: {
      registrations: true,
      groups: true,
    },
  },
} as const;

export const academicCycleRepository = {
  create(data: { name: string; startDate: Date; endDate: Date }) {
    return prisma.academicCycle.create({
      data,
      include: cycleListInclude,
    });
  },

  findByName(name: string, excludeId?: string) {
    return prisma.academicCycle.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
  },

  findById(id: string) {
    return prisma.academicCycle.findUnique({
      where: { id },
      select: { id: true },
    });
  },

  findByIdWithDependencies(id: string) {
    return prisma.academicCycle.findUnique({
      where: { id },
      select: {
        id: true,
        _count: {
          select: {
            registrations: true,
            groups: true,
            weeklyReports: true,
            studentEvaluations: true,
            defenseRecords: true,
            defenseGrades: true,
            finalResults: true,
          },
        },
      },
    });
  },

  update(id: string, data: { name: string; startDate: Date; endDate: Date }) {
    return prisma.academicCycle.update({
      where: { id },
      data,
      include: cycleListInclude,
    });
  },

  deleteById(id: string) {
    return prisma.academicCycle.delete({
      where: { id },
      select: { id: true },
    });
  },

  list() {
    return prisma.academicCycle.findMany({
      orderBy: { startDate: "desc" },
      include: cycleListInclude,
    });
  },
};
