import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, UserRole } from "../src/generated/prisma/client.js";
import { hashPassword } from "../src/shared/utils/password.util.js";
import { seedDemoTitleWorkflow } from "./seed-demo-titles.js";
import { seedDemoModule4Prerequisites } from "./seed-demo-module4-prereqs.js";
import { seedDemoTasks } from "./seed-demo-tasks.js";
import { seedRemainingDemoData } from "./seed-demo-all.js";
import { seedDemoAppeals } from "./seed-demo-appeals.js";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

interface SeedAccount {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  studentId?: string;
  password: string;
  role: UserRole;
  firstLoginCompleted: boolean;
  mustChangePassword: boolean;
}

const CORE_ACCOUNTS: SeedAccount[] = [
  {
    firstName: "System",
    lastName: "Admin",
    username: "superadmin",
    email: "admin@fypms.local",
    password: "Admin@1234",
    role: UserRole.SUPER_ADMIN,
    firstLoginCompleted: true,
    mustChangePassword: false,
  },
  {
    firstName: "Department",
    lastName: "Head",
    username: "depthead",
    email: "depthead@fypms.local",
    password: "Dept@1234",
    role: UserRole.DEPARTMENT_HEAD,
    firstLoginCompleted: true,
    mustChangePassword: false,
  },
  {
    firstName: "Abebe",
    lastName: "Advisor",
    username: "advisor1",
    email: "advisor1@fypms.local",
    password: "Advisor@1234",
    role: UserRole.ADVISOR,
    firstLoginCompleted: true,
    mustChangePassword: false,
  },
  {
    firstName: "Kebede",
    lastName: "Examiner",
    username: "examiner1",
    email: "examiner1@fypms.local",
    password: "Examiner@1234",
    role: UserRole.EXAMINER_COMMITTEE,
    firstLoginCompleted: true,
    mustChangePassword: false,
  },
  {
    firstName: "Almaz",
    lastName: "Proposal",
    username: "proposal1",
    email: "proposal1@fypms.local",
    password: "Proposal@1234",
    role: UserRole.PROPOSAL_COMMITTEE,
    firstLoginCompleted: true,
    mustChangePassword: false,
  },
  {
    firstName: "Dawit",
    lastName: "Student",
    username: "student1",
    email: "student1@fypms.local",
    studentId: "UGR/1001/14",
    password: "Student@1234",
    role: UserRole.STUDENT,
    firstLoginCompleted: true,
    mustChangePassword: false,
  },
  {
    firstName: "Sara",
    lastName: "Newcomer",
    username: "newstudent",
    email: "newstudent@fypms.local",
    password: "newstudent#",
    role: UserRole.STUDENT,
    firstLoginCompleted: false,
    mustChangePassword: true,
  },
];

async function main() {
  for (const account of CORE_ACCOUNTS) {
    const passwordHash = await hashPassword(account.password);

   const user = await prisma.user.upsert({
  where: { username: account.username },
  update: {},
  create: {
    firstName: account.firstName,
    lastName: account.lastName,
    username: account.username,
    email: account.email,
    passwordHash,
    role: account.role,
    isActive: true,
    ...(account.studentId !== undefined
      ? { studentId: account.studentId }
      : {}),
    firstLoginSetup: {
      create: {
        isCompleted: account.firstLoginCompleted,
        mustChangePassword: account.mustChangePassword,
        ...(account.firstLoginCompleted
          ? { completedAt: new Date() }
          : {}),
      },
    },
  },
});

if (user.role === UserRole.STUDENT) {
  await prisma.student.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });
}

if (user.role === UserRole.ADVISOR) {
  await prisma.advisor.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });
}
  }
  const existingStudents = await prisma.user.findMany({
  where: { role: UserRole.STUDENT },
  select: { id: true },
});

for (const student of existingStudents) {
  await prisma.student.upsert({
    where: { userId: student.id },
    update: {},
    create: { userId: student.id },
  });
}

const existingAdvisors = await prisma.user.findMany({
  where: { role: UserRole.ADVISOR },
  select: { id: true },
});

for (const advisor of existingAdvisors) {
  await prisma.advisor.upsert({
    where: { userId: advisor.id },
    update: {},
    create: { userId: advisor.id },
  });
}

  console.log(`Seeded ${CORE_ACCOUNTS.length} core accounts.`);
  await seedDemoTitleWorkflow(prisma);
  await seedDemoModule4Prerequisites(prisma);
  await seedDemoTasks(prisma);
  await seedRemainingDemoData(prisma);
  await seedDemoAppeals(prisma);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
