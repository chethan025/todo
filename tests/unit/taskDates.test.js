import assert from "node:assert/strict";
import { test } from "node:test";
import { matches } from "../../scripts/stand-in/supabase.mjs";
import { dueDay, endDate, firstDay, isOverdue, lastDay, onDay, onDays, overdue, taskDay, taskLink, upcoming } from "../../src/lib/taskDates.js";

const TODAY = "2027-03-09";
const DAYS = [null, "2027-03-05", "2027-03-08", TODAY, "2027-03-10", "2027-03-20"];
// Every way to date a task, saved as the app does.
const TASKS = DAYS.flatMap((date) => DAYS.map((due_date) => ({
  date, due_date, end_date: endDate(date, due_date), completed: false,
}))).filter((t) => !t.date || !t.due_date || t.due_date >= t.date);
const name = (t) => `${t.date} → ${t.due_date}`;
const names = (filter) => TASKS.filter(filter).map(name);
const found = (filters) => names((t) => filters.some((f) => matches(t, `or(${f})`)));

test("the database's overdue is the app's", () => {
  const parts = overdue(TODAY).map((p) => p.filter);
  assert.deepEqual(found(parts), names((t) => isOverdue(t, TODAY)));
  assert.ok(TASKS.every((t) => parts.filter((f) => matches(t, `or(${f})`)).length <= 1), "no task in both parts");
});

test("the database's upcoming is everything listed after today", () => {
  const parts = upcoming(TODAY).map((p) => p.filter);
  assert.deepEqual(found(parts), names((t) => taskDay(t, TODAY) > TODAY));
  assert.ok(TASKS.every((t) => parts.filter((f) => matches(t, `or(${f})`)).length <= 1), "no task in both parts");
});

test("a task is on every day it runs over", () => {
  const runsOver = (from, to) => (t) => firstDay(t) !== null && firstDay(t) <= to && lastDay(t) >= from;
  assert.deepEqual(found([onDay(TODAY)]), names(runsOver(TODAY, TODAY)));
  assert.deepEqual(found([onDays(TODAY, "2027-03-12")]), names(runsOver(TODAY, "2027-03-12")));
});

test("a task with only a start is late once that day has passed", () => {
  const t = { date: "2027-03-08", due_date: null, end_date: "2027-03-08", completed: false };
  assert.equal(dueDay(t), "2027-03-08");
  assert.ok(isOverdue(t, TODAY));
  assert.ok(!isOverdue({ ...t, completed: true }, TODAY));
});

test("every task has a page", () => {
  assert.equal(taskLink({ id: "a", project_id: "p", date: null, due_date: null }), "#/projects/p/a");
  assert.equal(taskLink({ id: "a", project_id: null, date: null, due_date: TODAY }), `#/scheduled/${TODAY}/a`);
  assert.equal(taskLink({ id: "a", project_id: null, date: null, due_date: null }), "#/scheduled/undated/a");
});
