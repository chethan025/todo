// The rules for a task's days, in one place. Every page, badge, link and
// database query that asks "which day is this task on?" or "is it late?"
// gets its answer here. (How dates are written is in date.js.)
//
// A task can have a start ("date"), a due date, both or neither. The database
// also keeps its last day (end_date): the due date, or the start for a one-day
// task. It's null without a start.

// Its last day, as saved.
export const endDate = (start, due) => (start ? (due && due >= start ? due : start) : null);

export const isUndated = (t) => !t.date && !t.due_date;

// Its first and last day on a calendar. A task with only a due date is on
// that day.
export const firstDay = (t) => t.date ?? t.due_date;
export function lastDay(t) {
  const first = firstDay(t);
  const last = t.due_date ?? t.end_date ?? first;
  return last > first ? last : first;
}

// The day it has to be done by: its due date, or its last day without one.
export const dueDay = (t) => t.due_date ?? t.end_date ?? t.date ?? null;

// Late: that day has passed and it isn't done.
export const isOverdue = (t, today) => !t.completed && dueDay(t) !== null && dueDay(t) < today;

// The day it's listed under among what comes after `after`: its start, or its
// due date when it has started already.
export const taskDay = (t, after) =>
  (t.date && (!after || t.date > after) ? t.date : t.due_date) ?? t.date;

/* ---------- Order ---------- */

const NEVER = "9999-12-31";
const timeOfDay = (t) => t.task_time ?? t.task_end_time ?? "99";

// By time of day, tasks without one last.
export const byTime = (a, b) => timeOfDay(a).localeCompare(timeOfDay(b));

// Soonest start first (a task with only a due date counts from that). Ties:
// due date, then time, then oldest first.
export const byStartDate = (a, b) =>
  (firstDay(a) ?? NEVER).localeCompare(firstDay(b) ?? NEVER)
  || (a.due_date ?? NEVER).localeCompare(b.due_date ?? NEVER)
  || byTime(a, b)
  || a.created_at.localeCompare(b.created_at);

// Longest overdue first.
export const byDueDay = (a, b) => dueDay(a).localeCompare(dueDay(b));

// In the order of the days after `after`.
export const byTaskDay = (after) => (a, b) => taskDay(a, after).localeCompare(taskDay(b, after)) || byTime(a, b);

/* ---------- The same rules as database filters (PostgREST's or=) ---------- */

// On this day: it runs over it, or is due on it.
export const onDay = (day) =>
  `and(date.lte.${day},end_date.gte.${day}),and(date.eq.${day},end_date.is.null),due_date.eq.${day}`;

// On any day from `from` to `to`, both included.
export const onDays = (from, to) =>
  `and(date.lte.${to},end_date.gte.${from}),and(date.gte.${from},date.lte.${to},end_date.is.null),and(due_date.gte.${from},due_date.lte.${to})`;

// Overdue, and what comes after a day, in two parts each: a list is cut off
// after so many rows, so the database has to put the right ones first, and it
// can only order by one column at a time. `order` is that column.
export const overdue = (today) => [
  { filter: `due_date.lt.${today}`, order: "due_date" },
  { filter: `and(due_date.is.null,end_date.lt.${today}),and(due_date.is.null,end_date.is.null,date.lt.${today})`, order: "end_date" },
];
export const upcoming = (after) => [
  { filter: `date.gt.${after}`, order: "date" },
  { filter: `and(due_date.gt.${after},date.is.null),and(due_date.gt.${after},date.lte.${after})`, order: "due_date" },
];

/* ---------- Where to find it ---------- */

// The page that shows a task, with it open.
export const taskLink = (t) => (t.project_id
  ? `#/projects/${t.project_id}/${t.id}`
  : `#/scheduled/${firstDay(t) ?? "undated"}/${t.id}`);
