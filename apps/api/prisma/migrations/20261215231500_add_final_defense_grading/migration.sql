-- CreateEnum
CREATE TYPE "DefenseStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "GradeStatus" AS ENUM ('DRAFT', 'SUBMITTED');

-- CreateEnum
CREATE TYPE "GradeComponentType" AS ENUM ('DOCUMENTATION', 'IMPLEMENTATION', 'PROPOSAL', 'INDIVIDUAL');

-- CreateEnum
CREATE TYPE "DefenseHistoryAction" AS ENUM ('DEFENSE_CREATED', 'DEFENSE_UPDATED', 'DEFENSE_COMPLETED', 'GRADE_DRAFT_SAVED', 'GRADE_SUBMITTED');

-- CreateTable
CREATE TABLE "DefenseRecord" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "groupId" UUID NOT NULL,
    "academicCycleId" UUID NOT NULL,
    "approvedTitleId" UUID,
    "examinerId" UUID,
    "createdById" UUID NOT NULL,
    "defenseDate" TIMESTAMP(3),
    "venue" TEXT,
    "status" "DefenseStatus" NOT NULL DEFAULT 'SCHEDULED',
    "notes" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DefenseRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Grade" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "defenseRecordId" UUID NOT NULL,
    "academicCycleId" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "examinerId" UUID NOT NULL,
    "status" "GradeStatus" NOT NULL DEFAULT 'DRAFT',
    "gradeVersion" INTEGER NOT NULL DEFAULT 1,
    "comments" TEXT,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Grade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GradeComponent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "gradeId" UUID NOT NULL,
    "component" "GradeComponentType" NOT NULL,
    "maxScore" DECIMAL(5,2) NOT NULL,
    "score" DECIMAL(5,2),
    "comments" TEXT,
    "evaluatorId" UUID NOT NULL,
    "evaluatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GradeComponent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DefenseHistory" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "defenseRecordId" UUID NOT NULL,
    "gradeId" UUID,
    "action" "DefenseHistoryAction" NOT NULL,
    "actorId" UUID NOT NULL,
    "previousStatus" TEXT,
    "newStatus" TEXT,
    "snapshot" JSONB,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DefenseHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DefenseRecord_groupId_status_idx" ON "DefenseRecord"("groupId", "status");

-- CreateIndex
CREATE INDEX "DefenseRecord_academicCycleId_status_idx" ON "DefenseRecord"("academicCycleId", "status");

-- CreateIndex
CREATE INDEX "DefenseRecord_examinerId_status_idx" ON "DefenseRecord"("examinerId", "status");

-- CreateIndex
CREATE INDEX "Grade_groupId_status_idx" ON "Grade"("groupId", "status");

-- CreateIndex
CREATE INDEX "Grade_studentId_academicCycleId_idx" ON "Grade"("studentId", "academicCycleId");

-- CreateIndex
CREATE INDEX "Grade_examinerId_idx" ON "Grade"("examinerId");

-- CreateIndex
CREATE UNIQUE INDEX "Grade_defenseRecordId_studentId_key" ON "Grade"("defenseRecordId", "studentId");

-- CreateIndex
CREATE INDEX "GradeComponent_gradeId_idx" ON "GradeComponent"("gradeId");

-- CreateIndex
CREATE UNIQUE INDEX "GradeComponent_gradeId_component_key" ON "GradeComponent"("gradeId", "component");

-- CreateIndex
CREATE INDEX "DefenseHistory_defenseRecordId_createdAt_idx" ON "DefenseHistory"("defenseRecordId", "createdAt");

-- CreateIndex
CREATE INDEX "DefenseHistory_gradeId_createdAt_idx" ON "DefenseHistory"("gradeId", "createdAt");

-- CreateIndex
CREATE INDEX "DefenseHistory_actorId_idx" ON "DefenseHistory"("actorId");

-- AddForeignKey
ALTER TABLE "DefenseRecord" ADD CONSTRAINT "DefenseRecord_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseRecord" ADD CONSTRAINT "DefenseRecord_academicCycleId_fkey" FOREIGN KEY ("academicCycleId") REFERENCES "AcademicCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseRecord" ADD CONSTRAINT "DefenseRecord_approvedTitleId_fkey" FOREIGN KEY ("approvedTitleId") REFERENCES "ProjectTitle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseRecord" ADD CONSTRAINT "DefenseRecord_examinerId_fkey" FOREIGN KEY ("examinerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseRecord" ADD CONSTRAINT "DefenseRecord_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grade" ADD CONSTRAINT "Grade_defenseRecordId_fkey" FOREIGN KEY ("defenseRecordId") REFERENCES "DefenseRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grade" ADD CONSTRAINT "Grade_academicCycleId_fkey" FOREIGN KEY ("academicCycleId") REFERENCES "AcademicCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grade" ADD CONSTRAINT "Grade_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ProjectGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grade" ADD CONSTRAINT "Grade_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grade" ADD CONSTRAINT "Grade_examinerId_fkey" FOREIGN KEY ("examinerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GradeComponent" ADD CONSTRAINT "GradeComponent_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "Grade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GradeComponent" ADD CONSTRAINT "GradeComponent_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseHistory" ADD CONSTRAINT "DefenseHistory_defenseRecordId_fkey" FOREIGN KEY ("defenseRecordId") REFERENCES "DefenseRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseHistory" ADD CONSTRAINT "DefenseHistory_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "Grade"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefenseHistory" ADD CONSTRAINT "DefenseHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
