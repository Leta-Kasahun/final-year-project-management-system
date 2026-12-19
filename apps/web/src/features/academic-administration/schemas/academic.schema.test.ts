import assert from "node:assert/strict";
import test from "node:test";
import {
  batchStudentRegistrationFormSchema,
  createCycleFormSchema,
  createGroupFormSchema,
  studentRegistrationFormSchema,
} from "./academic.schema";

test("createCycleFormSchema rejects an invalid date range", () => {
  const result = createCycleFormSchema.safeParse({
    name: "2026/2027",
    startDate: "2026-09-01",
    endDate: "2026-08-31",
  });

  assert.equal(result.success, false);
});

test("createGroupFormSchema enforces 3-5 members", () => {
  const ids = ["one", "two", "three"];
  const valid = createGroupFormSchema.safeParse({
    name: "Team Alpha",
    cycleId: "cycle-one",
    studentUserIds: ids,
  });
  const invalid = createGroupFormSchema.safeParse({
    name: "Team Alpha",
    cycleId: "cycle-one",
    studentUserIds: ids.slice(0, 2),
  });

  assert.equal(valid.success, true);
  assert.equal(invalid.success, false);
});

test("createGroupFormSchema rejects duplicate selections", () => {
  const result = createGroupFormSchema.safeParse({
    name: "Team Alpha",
    cycleId: "cycle-one",
    studentUserIds: ["one", "one", "three"],
  });

  assert.equal(result.success, false);
});

test("studentRegistrationFormSchema requires both selections", () => {
  const result = studentRegistrationFormSchema.safeParse({
    cycleId: "",
    studentUserId: "student-one",
  });

  assert.equal(result.success, false);
});

test("batchStudentRegistrationFormSchema requires a cycle and at least one student", () => {
  const emptyStudents = batchStudentRegistrationFormSchema.safeParse({
    cycleId: "cycle-one",
    studentUserIds: [],
  });
  const valid = batchStudentRegistrationFormSchema.safeParse({
    cycleId: "cycle-one",
    studentUserIds: ["student-one", "student-two"],
  });

  assert.equal(emptyStudents.success, false);
  assert.equal(valid.success, true);
});
