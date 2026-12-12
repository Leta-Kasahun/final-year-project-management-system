import assert from "node:assert/strict";
import test from "node:test";
import {
  addMemberSchema,
  createCycleSchema,
  createGroupSchema,
  registerStudentSchema,
} from "./index.js";

test("createCycleSchema rejects an end date before the start date", () => {
  const result = createCycleSchema.safeParse({
    name: "2026/2027",
    startDate: "2026-09-01",
    endDate: "2026-08-31",
  });

  assert.equal(result.success, false);
});

test("createCycleSchema accepts a valid cycle", () => {
  const result = createCycleSchema.safeParse({
    name: "2026/2027",
    startDate: "2026-09-01",
    endDate: "2027-06-30",
  });

  assert.equal(result.success, true);
});

test("createGroupSchema enforces the 3-5 member boundary", () => {
  const validStudentIds = [
    "11111111-1111-4111-8111-111111111111",
    "22222222-2222-4222-8222-222222222222",
    "33333333-3333-4333-8333-333333333333",
  ];

  const valid = createGroupSchema.safeParse({
    name: "Team Alpha",
    cycleId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    studentUserIds: validStudentIds,
  });
  const tooSmall = createGroupSchema.safeParse({
    name: "Team Alpha",
    cycleId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    studentUserIds: validStudentIds.slice(0, 2),
  });

  assert.equal(valid.success, true);
  assert.equal(tooSmall.success, false);
});

test("createGroupSchema rejects duplicate students", () => {
  const studentId = "11111111-1111-4111-8111-111111111111";
  const result = createGroupSchema.safeParse({
    name: "Team Alpha",
    cycleId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    studentUserIds: [studentId, studentId, "33333333-3333-4333-8333-333333333333"],
  });

  assert.equal(result.success, false);
});

test("registration and member schemas validate UUID inputs", () => {
  assert.equal(
    registerStudentSchema.safeParse({
      studentUserId: "11111111-1111-4111-8111-111111111111",
      cycleId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    }).success,
    true,
  );
  assert.equal(
    addMemberSchema.safeParse({ studentUserId: "not-a-uuid" }).success,
    false,
  );
});
