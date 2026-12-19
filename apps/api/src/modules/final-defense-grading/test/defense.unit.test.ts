import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import {
  DefenseStatus,
  GradeComponentType,
  GradeStatus,
  Prisma,
} from "../../../generated/prisma/client.js";
import {
  createDefenseBodySchema,
  saveDraftGradesBodySchema,
  submitDefenseGradesBodySchema,
  updateDefenseBodySchema,
} from "../schemas/index.js";
import {
  computeRawTotal,
  toM08DefenseGradeInput,
} from "../services/defense.mapper.js";
import { GRADE_COMPONENT_MAXIMA, TOTAL_DEFENSE_MARKS } from "../types/index.js";

describe("Module 8 Unit Tests — Final Defense & Examiner Grading", () => {
  test("examiner component maxima equal 30/30/20 totaling 80", () => {
    const sum =
      GRADE_COMPONENT_MAXIMA.DOCUMENTATION +
      GRADE_COMPONENT_MAXIMA.IMPLEMENTATION +
      GRADE_COMPONENT_MAXIMA.PROPOSAL;
    expect(sum).toBe(TOTAL_DEFENSE_MARKS);
    expect(TOTAL_DEFENSE_MARKS).toBe(80);
    expect(GRADE_COMPONENT_MAXIMA.DOCUMENTATION).toBe(30);
    expect(GRADE_COMPONENT_MAXIMA.IMPLEMENTATION).toBe(30);
    expect(GRADE_COMPONENT_MAXIMA.PROPOSAL).toBe(20);
  });

  test("submitDefenseGradesBodySchema accepts 0 marks and decimals within limits", () => {
    const zeroResult = submitDefenseGradesBodySchema.safeParse({
      grades: [
        {
          studentId: randomUUID(),
          documentationMark: 0,
          implementationMark: 0,
          proposalMark: 0,
        },
      ],
    });
    expect(zeroResult.success).toBe(true);

    const decimalResult = submitDefenseGradesBodySchema.safeParse({
      grades: [
        {
          studentId: randomUUID(),
          documentationMark: 28.5,
          implementationMark: 29.25,
          proposalMark: 18.75,
          comments: "Strong system integration and defense delivery.",
        },
      ],
    });
    expect(decimalResult.success).toBe(true);
  });

  test("submitDefenseGradesBodySchema rejects negative, out-of-range, non-finite, missing, or individualMark entries", () => {
    const sid = randomUUID();

    expect(
      submitDefenseGradesBodySchema.safeParse({
        grades: [
          {
            studentId: sid,
            documentationMark: -1,
            implementationMark: 20,
            proposalMark: 15,
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      submitDefenseGradesBodySchema.safeParse({
        grades: [
          {
            studentId: sid,
            documentationMark: 30.1,
            implementationMark: 25,
            proposalMark: 15,
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      submitDefenseGradesBodySchema.safeParse({
        grades: [
          {
            studentId: sid,
            documentationMark: 25,
            implementationMark: 25,
            proposalMark: 21,
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      submitDefenseGradesBodySchema.safeParse({
        grades: [
          {
            studentId: sid,
            documentationMark: Number.NaN,
            implementationMark: 25,
            proposalMark: 15,
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      submitDefenseGradesBodySchema.safeParse({
        grades: [
          {
            studentId: sid,
            documentationMark: 25,
            implementationMark: 25,
            proposalMark: 15,
            individualMark: 15,
          },
        ],
      }).success,
    ).toBe(false);

    expect(
      submitDefenseGradesBodySchema.safeParse({
        grades: [
          {
            studentId: sid,
            documentationMark: 25,
            implementationMark: 25,
          },
        ],
      }).success,
    ).toBe(false);
  });

  test("saveDraftGradesBodySchema permits partial/null marks, rejects individualMark, and rejects duplicate studentId", () => {
    const sid = randomUUID();
    const partial = saveDraftGradesBodySchema.safeParse({
      grades: [
        {
          studentId: sid,
          documentationMark: 24,
        },
      ],
    });
    expect(partial.success).toBe(true);

    const rejectedIndiv = saveDraftGradesBodySchema.safeParse({
      grades: [
        {
          studentId: sid,
          documentationMark: 24,
          individualMark: 15,
        },
      ],
    });
    expect(rejectedIndiv.success).toBe(false);

    const rejectedIndivComment = saveDraftGradesBodySchema.safeParse({
      grades: [
        {
          studentId: sid,
          componentComments: { INDIVIDUAL: "Not allowed" },
        },
      ],
    });
    expect(rejectedIndivComment.success).toBe(false);

    const duplicate = saveDraftGradesBodySchema.safeParse({
      grades: [
        { studentId: sid, documentationMark: 20 },
        { studentId: sid, documentationMark: 22 },
      ],
    });
    expect(duplicate.success).toBe(false);
  });

  test("createDefenseBodySchema and updateDefenseBodySchema enforce valid inputs", () => {
    expect(
      createDefenseBodySchema.safeParse({
        groupId: randomUUID(),
        defenseDate: "2026-12-20T09:00:00.000Z",
        venue: "Room B-204",
      }).success,
    ).toBe(true);

    expect(
      updateDefenseBodySchema.safeParse({}).success,
    ).toBe(false);

    expect(
      updateDefenseBodySchema.safeParse({
        status: DefenseStatus.IN_PROGRESS,
        venue: "Main Auditorium",
      }).success,
    ).toBe(true);
  });

  test("computeRawTotal sums examiner 30/30/20 marks without floating point drift and returns null when incomplete", () => {
    expect(
      computeRawTotal({
        DOCUMENTATION: 25.1,
        IMPLEMENTATION: 25.2,
        PROPOSAL: 15.1,
        INDIVIDUAL: null,
      }),
    ).toBe(65.4);

    expect(
      computeRawTotal({
        DOCUMENTATION: 25,
        IMPLEMENTATION: 25,
        PROPOSAL: null,
        INDIVIDUAL: 15,
      }),
    ).toBeNull();
  });

  test("toM08DefenseGradeInput maps Module 8 Grade into Module 10 contract", () => {
    const now = new Date("2026-12-15T20:00:00.000Z");
    const defenseId = randomUUID();
    const cycleId = randomUUID();
    const titleId = randomUUID();
    const groupId = randomUUID();
    const studentProfileId = randomUUID();
    const studentUserId = randomUUID();
    const examinerId = randomUUID();

    const mapped = toM08DefenseGradeInput({
      id: randomUUID(),
      defenseRecordId: defenseId,
      academicCycleId: cycleId,
      groupId,
      studentId: studentProfileId,
      examinerId,
      status: GradeStatus.SUBMITTED,
      gradeVersion: 2,
      comments: "Well executed defense",
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
      defenseRecord: { approvedTitleId: titleId },
      student: {
        id: studentProfileId,
        userId: studentUserId,
        user: {
          id: studentUserId,
          firstName: "Dawit",
          lastName: "Student",
          username: "student1",
          studentId: "UGR/1001/14",
        },
      },
      examiner: {
        id: examinerId,
        firstName: "Kebede",
        lastName: "Examiner",
        username: "examiner1",
        studentId: null,
      },
      components: [
        {
          id: randomUUID(),
          gradeId: randomUUID(),
          component: GradeComponentType.DOCUMENTATION,
          maxScore: new Prisma.Decimal(30),
          score: new Prisma.Decimal(27),
          comments: null,
          evaluatorId: examinerId,
          evaluatedAt: now,
          updatedAt: now,
          evaluator: {
            id: examinerId,
            firstName: "Kebede",
            lastName: "Examiner",
            username: "examiner1",
            studentId: null,
          },
        },
        {
          id: randomUUID(),
          gradeId: randomUUID(),
          component: GradeComponentType.IMPLEMENTATION,
          maxScore: new Prisma.Decimal(30),
          score: new Prisma.Decimal(28),
          comments: null,
          evaluatorId: examinerId,
          evaluatedAt: now,
          updatedAt: now,
          evaluator: {
            id: examinerId,
            firstName: "Kebede",
            lastName: "Examiner",
            username: "examiner1",
            studentId: null,
          },
        },
        {
          id: randomUUID(),
          gradeId: randomUUID(),
          component: GradeComponentType.PROPOSAL,
          maxScore: new Prisma.Decimal(20),
          score: new Prisma.Decimal(18),
          comments: null,
          evaluatorId: examinerId,
          evaluatedAt: now,
          updatedAt: now,
          evaluator: {
            id: examinerId,
            firstName: "Kebede",
            lastName: "Examiner",
            username: "examiner1",
            studentId: null,
          },
        },
        {
          id: randomUUID(),
          gradeId: randomUUID(),
          component: GradeComponentType.INDIVIDUAL,
          maxScore: new Prisma.Decimal(20),
          score: new Prisma.Decimal(19),
          comments: null,
          evaluatorId: examinerId,
          evaluatedAt: now,
          updatedAt: now,
          evaluator: {
            id: examinerId,
            firstName: "Kebede",
            lastName: "Examiner",
            username: "examiner1",
            studentId: null,
          },
        },
      ],
    });

    expect(mapped).toEqual({
      defenseRecordId: defenseId,
      academicCycleId: cycleId,
      projectId: titleId,
      groupId,
      studentId: studentUserId,
      studentProfileId,
      examinerId,
      documentationMark: 27,
      implementationMark: 28,
      proposalMark: 18,
      individualMark: 19,
      gradeVersion: 2,
      gradingStatus: "SUBMITTED",
      comments: "Well executed defense",
      createdAt: "2026-12-15T20:00:00.000Z",
      updatedAt: "2026-12-15T20:00:00.000Z",
    });
  });
});
