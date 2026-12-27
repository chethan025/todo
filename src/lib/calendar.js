// The calendar's dates and layout (pages/CalendarPage.jsx). Weeks start on
// Monday. Days are YYYY-MM-DD strings, times are minutes since midnight.
import { addDays, daysBetween, hoursText, localDate, minutes } from "./date";
import { eventHours, eventTimes } from "./events";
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
//     start, end (minutes, null for all day), time (as written), done,
//     group (what the filters switch), color (a project's or event type's), href | task }
// An event with a from and a to time takes up its hours, on each of its days.
export function eventItem(e) {
  const many = Boolean(e.end_date && e.end_date > e.event_date);
  const from = minutes(e.event_time);
  const to = minutes(e.event_end_time);
  const hours = from !== null && to > from;
  // Several days with only a start time, like a trip, go on day and night.
  const start = many && !hours ? null : from;
  return {
    key: `e${e.id}`, id: e.id, kind: "event", group: "event", title: e.name, first: e.event_date, last: many ? e.end_date : e.event_date,
    start, end: start === null ? null : hours ? to : Math.min(1440, start + EVENT_LENGTH),
    time: eventHours(e), color: e.type ? projectColor(e.type) : undefined, href: `#/events/${e.id}`,
  };
}

// An event as often as it's on between two days. A daily one is a single
// block across its days.
export function eventItems(e, from, to) {
  if (e.repeats !== "daily") return eventTimes(e, from, to).map((one) => ({ ...eventItem(one), key: `e${e.id}-${one.event_date}` }));
  return e.event_date > to ? [] : [{ ...eventItem(e), last: addDays(to, 1) }];
}

// A task with a time takes up its hours, on each of its days.
export function taskItem(t) {
  const first = t.date ?? t.due_date;
  const end = t.due_date ?? t.end_date ?? first;
  const from = minutes(t.task_time);
  const to = minutes(t.task_end_time);
  // With only an end time it's drawn just before it.
  const start = from ?? (to === null ? null : Math.max(0, to - TASK_LENGTH));
  const until = to !== null && to > start ? to : start + TASK_LENGTH;
  return {
    key: `t${t.id}`, id: t.id, kind: "task", group: t.project_id ?? "task", title: t.title, first, last: end > first ? end : first,
    start, end: start === null ? null : Math.min(1440, until),
    time: hoursText(t), done: t.completed, project: t.project ?? null,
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

/* ----- Timed items in a week -----
   Lengths are in minutes. A drawn top and end can differ a little from the
   item's own hours, to leave room for the title of the block under it. */
const SHORTEST = 28; // the least a block is drawn at
const HEAD = 26; // a block's title line
const overlap = (a, b) => a.top < b.end && b.top < a.end;

// What has the same hours on several of the days shown: one block across them.
// Two at the same hours are stepped, so each one's title stays in sight; the
// one that starts lower lies on top.
// -> [{ item, col, span, top, end, depth, before, after }], lowest layer first
export function timedSpans(items, days) {
  const placed = [];
  items
    .filter((i) => i.start !== null)
    .map((item) => ({ item, col: days.findIndex((d) => isOn(item, d)), last: days.findLastIndex((d) => isOn(item, d)) }))
    .filter((s) => s.last > s.col)
    .map((s) => ({ ...s, span: s.last - s.col + 1, size: (s.last - s.col + 1) * (s.item.end - s.item.start) }))
    .sort((a, b) => b.size - a.size || a.col - b.col || a.item.title.localeCompare(b.item.title))
    .forEach(({ item, col, last, span }) => {
      const others = placed.filter((o) => o.col <= last && col < o.col + o.span).sort((a, b) => a.top - b.top);
      let top = item.start;
      for (const o of others) if (Math.abs(top - o.top) < HEAD) top = o.top + HEAD;
      const me = { item, col, span, top, end: Math.max(item.end, top + SHORTEST) };
      const under = others.filter((o) => overlap(o, me) && o.top < top);
      // Ending together, the lower one's edge stays in sight.
      for (const o of under) if (me.end === o.end && me.end - 3 >= top + SHORTEST) me.end -= 3;
      placed.push({
        ...me, depth: under.length ? Math.max(...under.map((o) => o.depth)) + 1 : 0,
        before: item.first < days[0], after: item.last > days.at(-1),
      });
    });
  return placed.sort((a, b) => a.top - b.top);
}

// One day's other timed items as blocks. At the same time, the longer one
// holds the shorter: a block that lies within another is drawn inside it,
// below its title. Blocks that only partly overlap, or don't fit inside, share
// the width. `under` are the blocks stretched over this day: what lies within
// them is drawn inside, and what only partly overlaps takes the right half.
// -> [{ item, top, end, depth, holds, room, half, left, width }], outer ones
//    first. room: what's free for its own text. left, width: [share, px].
export function timedBlocks(items, day, under = []) {
  const stretched = new Set(under.map((s) => s.item));
  const list = items.filter((i) => i.start !== null && isOn(i, day) && !stretched.has(i))
    .sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start || a.title.localeCompare(b.title));
  const roots = [];
  const put = (item, among, around) => {
    // The smallest block here that covers it and has room for one more.
    const holder = among.filter((b) => b.item.start <= item.start && b.item.end >= item.end
      && b.end - b.top >= HEAD + SHORTEST + 2).at(-1);
    if (holder) return put(item, holder.inner, holder);
    let top = around ? Math.max(item.start, around.top + HEAD) : item.start;
    let end = Math.max(item.end, top + SHORTEST);
    if (around && end > around.end - 2) {
      end = around.end - 2;
      top = Math.min(top, end - SHORTEST);
    }
    among.push({ item, top, end, depth: around ? around.depth + 1 : 0, inner: [] });
  };
  // The stretched blocks it lies on, if they all have room for it, as one
  // around it; otherwise it goes beside them.
  const ground = (item) => {
    const on = under.filter((s) => overlap(s, { top: item.start, end: Math.max(item.end, item.start + SHORTEST) }));
    if (!on.length) return null;
    const top = Math.max(...on.map((s) => s.top));
    const end = Math.min(...on.map((s) => s.end));
    const fits = on.every((s) => s.item.start <= item.start && s.item.end >= item.end) && end - top >= HEAD + SHORTEST + 2;
    return fits ? { top, end, depth: Math.max(...on.map((s) => s.depth)) } : "beside";
  };
  for (const item of list) {
    const g = ground(item);
    const before = roots.length;
    put(item, roots, g === "beside" ? null : g);
    if (g && roots.length > before) Object.assign(roots.at(-1), g === "beside" ? { beside: true, depth: 1 } : { within: g.depth + 1 });
  }

  const out = [];
  const lay = (blocks, areaOf) => {
    const sorted = [...blocks].sort((a, b) => a.top - b.top || b.end - a.end);
    let group = [];
    let ends = []; // when each column of the group is free
    const close = () => {
      const n = ends.length;
      const area = areaOf(group.map((g) => g.b));
      for (const { b, col } of group) {
        const { item, top, end, depth, inner } = b;
        const left = [area.left[0] + (area.width[0] * col) / n, area.left[1] + (area.width[1] * col) / n];
        const width = [area.width[0] / n, area.width[1] / n - 2];
        out.push({
          item, top, end, depth, left, width, split: n > 1 || Boolean(area.half), half: Boolean(area.half),
          holds: inner.length > 0, room: Math.min(end, ...inner.map((i) => i.top)) - top,
        });
        lay(inner, () => ({ left: [left[0], left[1] + 5], width: [width[0], width[1] - 8], half: area.half }));
      }
      group = [];
      ends = [];
    };
    for (const b of sorted) {
      if (group.length && b.top >= Math.max(...ends)) close();
      let col = ends.findIndex((e) => e <= b.top);
      if (col < 0) col = ends.length;
      ends[col] = b.end;
      group.push({ b, col });
    }
    if (group.length) close();
  };
  lay(roots, (group) => {
    if (group.some((b) => b.beside)) return { left: [0.5, 0], width: [0.5, -4], half: true };
    const inset = 5 * Math.max(0, ...group.map((b) => b.within ?? 0));
    return { left: [0, 2 + inset], width: [1, -6 - 2 * inset] };
  });
  return out;
}
