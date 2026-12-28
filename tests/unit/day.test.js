import assert from "node:assert/strict";
import { test } from "node:test";
import { daySummary } from "../../src/lib/day.js";

const t = (id, completed = false) => ({ id, completed });

test("a late task that's done counts as done", () => {
  const day = daySummary({ tasks: [t(1), t(2, true)], overdue: [t(3), t(4, true)], routines: [t(5, true), t(6)] });
  assert.deepEqual([day.left, day.done, day.total, day.lateLeft], [3, 3, 6, 1]);
});

test("a task in more than one list counts once", () => {
  const day = daySummary({ tasks: [t(1)], overdue: [t(1), t(2, true)], finished: [t(2, true), t(3, true)] });
  assert.deepEqual([day.left, day.done, day.total], [1, 2, 3]);
  assert.deepEqual(day.doneTasks.map((x) => x.id), [2, 3]);
  assert.deepEqual(day.late, []);
});

test("an empty day", () => assert.equal(daySummary({}).total, 0));
