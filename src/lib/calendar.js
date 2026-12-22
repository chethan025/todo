// The calendar's dates and layout (pages/CalendarPage.jsx). Weeks start on
// Monday. Days are YYYY-MM-DD strings, times are minutes since midnight.
import { addDays, daysBetween, localDate } from "./date";
import { projectColor } from "./projectStyle";

const parts = (ymd) => ymd.split("-").map(Number);
const toDate = (ymd) => { const [y, m, d] = parts(ymd); return new Date(y, m - 1, d); };

export const weekStart = (ymd) => addDays(ymd, -((toDate(ymd).getDay() + 6) % 7));
export const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => addDays(first, i));
export const weekOf = (ymd) => daysFrom(weekStart(ymd), 7);

// The whole weeks that cover a day's month.
export function monthWeeks(ymd) {
  const [y, m] = parts(ymd);
  const last = localDate(new Date(y, m, 0));
  const first = weekStart(`${ymd.slice(0, 7)}-01`);
  const weeks = [];
  for (let d = first; d <= last; d = addDays(d, 7)) weeks.push(daysFrom(d, 7));
  return weeks;
}

// Every day of a day's month.
export function monthDays(ymd) {
  const [y, m] = parts(ymd);
  return daysFrom(`${ymd.slice(0, 7)}-01`, new Date(y, m, 0).getDate());
}

// The same day n months on (the 31st becomes the month's last day).
export function addMonths(ymd, n) {
  const [y, m, d] = parts(ymd);
  const last = new Date(y, m + n, 0).getDate();
  return localDate(new Date(y, m - 1 + n, Math.min(d, last)));
}

// ISO week number: the week belongs to the year its Thursday is in.
export function weekNumber(ymd) {
  const thursday = addDays(weekStart(ymd), 3);
  return 1 + Math.floor(daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday) / 7);
}

const text = (ymd, opts) => toDate(ymd).toLocaleDateString(undefined, opts);
export const weekdayText = (ymd, weekday = "short") => text(ymd, { weekday });
export const monthText = (ymd) => text(ymd, { month: "long", year: "numeric" });
export const longDay = (ymd) => text(ymd, { weekday: "long", day: "numeric", month: "long" });
export const dayNumber = (ymd) => Number(ymd.slice(8));

// "December 21 – 27, 2026", in the reader's own order.
export const weekText = (first, month = "long") =>
  new Intl.DateTimeFormat(undefined, { day: "numeric", month, year: "numeric" })
    .formatRange(toDate(first), toDate(addDays(first, 6)));

const minutes = (t) => { if (!t) return null; const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const hourText = (h) => `${String(h).padStart(2, "0")}:00`;

// How long something with only a start time is drawn.
const EVENT_LENGTH = 60;
const ROUTINE_LENGTH = 30;
const TASK_LENGTH = 30;

// Everything on the calendar as one kind of item:
//   { key, id, kind: "event" | "routine" | "task", title, first, last,
//     start, end (minutes, null for all day), time (as written), done,
//     group (what the filters switch), color (a project's), href | task }
export function eventItem(e) {
  const start = minutes(e.event_time);
  const many = Boolean(e.end_date && e.end_date > e.event_date);
  return {
    key: `e${e.id}`, id: e.id, kind: "event", group: "event", title: e.name, first: e.event_date, last: many ? e.end_date : e.event_date,
    start: many ? null : start, end: many || start === null ? null : Math.min(1440, start + EVENT_LENGTH),
    time: e.event_time?.slice(0, 5) ?? "", href: `#/events/${e.id}`,
  };
}

// A one-day task with a time sits at that time; a longer one stays in the
// all-day row, and its time is when it's due.
export function taskItem(t) {
  const first = t.date ?? t.due_date;
  const end = t.due_date ?? t.end_date ?? first;
  const start = end > first ? null : minutes(t.task_time);
  return {
    key: `t${t.id}`, id: t.id, kind: "task", group: t.project_id ?? "task", title: t.title, first, last: end > first ? end : first,
    start, end: start === null ? null : Math.min(1440, start + TASK_LENGTH), time: t.task_time?.slice(0, 5) ?? "", done: t.completed, project: t.project ?? null,
    color: t.project ? projectColor(t.project) : null, task: t,
  };
}

// A routine on one day. Whether it was ticked is only known for today.
export function routineItem(r, day, today) {
  const start = minutes(r["start-time"]);
  if (start === null || localDate(new Date(r.created_at)) > day) return null;
  const until = minutes(r["end-time"]);
  const times = [r["start-time"], r["end-time"]].filter(Boolean).map((t) => t.slice(0, 5));
  return {
    key: `r${r.id}-${day}`, id: r.id, kind: "routine", group: "routine", title: r.title, first: day, last: day,
    start, end: until === null ? Math.min(1440, start + ROUTINE_LENGTH) : until > start ? until : 1440,
    time: times.join(" – "), done: day === today && r.completed, href: "#/daily",
  };
}

export const isOn = (item, day) => item.first <= day && item.last >= day;

// The all-day row: each item once, across the days it covers, in the first
// free lane. -> [{ item, col, span, lane, before, after }], longest first
export function allDayBars(items, days) {
  const lanes = [];
  return items
    .filter((i) => i.start === null && i.first <= days.at(-1) && i.last >= days[0])
    .sort((a, b) => a.first.localeCompare(b.first) || b.last.localeCompare(a.last))
    .map((item) => {
      const col = Math.max(0, days.findIndex((d) => d >= item.first));
      const end = days.findLastIndex((d) => d <= item.last);
      let lane = lanes.findIndex((busyTo) => busyTo < col);
      if (lane < 0) lane = lanes.length;
      lanes[lane] = end;
      return { item, col, span: end - col + 1, lane, before: item.first < days[0], after: item.last > days.at(-1) };
    });
}

// One day's timed items, side by side where they overlap.
// -> [{ item, col, cols }]
const SHORTEST = 30; // a shorter item still takes up this much room
export function timedBlocks(items, day) {
  const list = items.filter((i) => i.start !== null && i.first === day)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let group = [];
  let ends = []; // when each column of the group is free
  const close = () => { group.forEach((b) => { b.cols = ends.length; }); out.push(...group); group = []; ends = []; };
  for (const item of list) {
    if (group.length && item.start >= Math.max(...ends)) close();
    let col = ends.findIndex((e) => e <= item.start);
    if (col < 0) col = ends.length;
    ends[col] = Math.max(item.end, item.start + SHORTEST);
    group.push({ item, col, cols: 1 });
  }
  close();
  return out;
}
