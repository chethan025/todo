// The calendar's dates and layout (pages/CalendarPage.jsx). Weeks start on
// Monday. Days are YYYY-MM-DD strings, times are minutes since midnight.
import { addDays, daysBetween, formatTime, hoursText, isOneDay, localDate, minutes } from "./date";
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

export const hourText = (h) => `${String(h).padStart(2, "0")}:00`;

// How long something with only a start time is drawn.
const EVENT_LENGTH = 60;
const ROUTINE_LENGTH = 30;
const TASK_LENGTH = 30;

// Everything on the calendar as one kind of item:
//   { key, id, kind: "event" | "routine" | "task", title, first, last,
//     start, end (minutes, null for all day), time (as written), endTime (a longer
//     task's due time), done,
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

// A one-day task with a time takes up its hours; a longer one stays in the
// all-day row, with its start time first and its due time last.
export function taskItem(t) {
  const first = t.date ?? t.due_date;
  const end = t.due_date ?? t.end_date ?? first;
  const oneDay = isOneDay(t);
  const from = oneDay ? minutes(t.task_time) : null;
  const to = oneDay ? minutes(t.task_end_time) : null;
  // With only an end time it's drawn just before it.
  const start = from ?? (to === null ? null : Math.max(0, to - TASK_LENGTH));
  const until = to !== null && to > start ? to : start + TASK_LENGTH;
  return {
    key: `t${t.id}`, id: t.id, kind: "task", group: t.project_id ?? "task", title: t.title, first, last: end > first ? end : first,
    start, end: start === null ? null : Math.min(1440, until),
    time: oneDay ? hoursText(t) : formatTime(t.task_time), endTime: oneDay ? "" : formatTime(t.task_end_time), done: t.completed, project: t.project ?? null,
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

// A month's week: every item once, stretched over the days it covers, the
// longer ones on top. There's room for a few lines; a day with more gives its
// last line to "+N more", and an item is cut there and goes on after it.
// -> { lines: [{ item, col, span, lane, before, after }], hidden: [[items] per day] }
export function monthLines(items, days, room) {
  const taken = []; // lane -> which days are in use
  const placed = items
    .filter((i) => i.first <= days.at(-1) && i.last >= days[0])
    .sort((a, b) => (b.last > b.first) - (a.last > a.first) || a.first.localeCompare(b.first)
      || b.last.localeCompare(a.last) || (a.start ?? -1) - (b.start ?? -1))
    .map((item) => {
      const on = days.map((d) => isOn(item, d));
      let lane = taken.findIndex((t) => !t.some((busy, c) => busy && on[c]));
      if (lane < 0) lane = taken.push(days.map(() => false)) - 1;
      on.forEach((is, c) => { if (is) taken[lane][c] = true; });
      return { item, lane, on };
    });
  const roomOn = days.map((_, c) => (placed.some((p) => p.on[c] && p.lane >= room) ? room - 1 : room));
  const lines = [];
  for (const { item, lane, on } of placed) {
    for (let c = 0; c < days.length; c++) {
      if (!on[c] || lane >= roomOn[c]) continue;
      const col = c;
      while (on[c + 1] && lane < roomOn[c + 1]) c++;
      lines.push({ item, lane, col, span: c - col + 1, before: item.first < days[col], after: item.last > days[c] });
    }
  }
  return { lines, hidden: days.map((_, c) => placed.filter((p) => p.on[c] && p.lane >= roomOn[c]).map((p) => p.item)) };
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
