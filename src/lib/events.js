// Event timing. An event starts at event_date + event_time (local time);
// without a time it covers the whole day. With an end_date it runs from
// its first day to its last. It's over at event_end_time on its last day, or
// without one at the end of that day. Its countdown runs from
// countdown_from to the start of the event.
//
// A repeating event is saved once, with the dates of its first time. Take the
// one that's on or comes next with currentTime() before asking about it.
import { addDays, addMonths, daysBetween, formatDate, hoursText, localDate } from "./date";

// A local Date for a YYYY-MM-DD date and optional "HH:MM[:SS]" time.
export function localMoment(ymd, time = null) {
  const [y, m, d] = ymd.split("-").map(Number);
  const [h = 0, min = 0] = time ? time.split(":").map(Number) : [];
  return new Date(y, m - 1, d, h, min);
}

// Its hours: "18:30 – 20:00", "18:30" or "".
export const eventHours = (e) => (e.event_time ? hoursText({ task_time: e.event_time, task_end_time: e.event_end_time }) : "");

// True if the event covers more than one day.
export const isMultiDay = (e) => Boolean(e.end_date && e.end_date !== e.event_date);

// "Sat, 20 Dec · 18:30 – 20:00", "20 Dec – 23 Dec" (or just the date for an
// all-day, one-day event), and "Every week" if it repeats.
export function eventWhen(e) {
  const days = isMultiDay(e) ? `${formatDate(e.event_date, { weekday: false })} – ${formatDate(e.end_date, { weekday: false })}` : formatDate(e.event_date);
  return [days, eventHours(e), repeatOf(e)?.every].filter(Boolean).join(" · ");
}

/* ---------- Repeating ---------- */
// longest: the most days it can last without running into the next one.
export const REPEATS = [
  { value: "daily", label: "Daily", every: "Every day", longest: 1, nth: (day, n) => addDays(day, n), near: (days) => days },
  { value: "weekly", label: "Weekly", every: "Every week", longest: 7, nth: (day, n) => addDays(day, n * 7), near: (days) => days / 7 },
  // The 31st becomes the last day of a shorter month.
  { value: "monthly", label: "Monthly", every: "Every month", longest: 28, nth: addMonths, near: (days) => days / 31 },
  { value: "yearly", label: "Yearly", every: "Every year", longest: 365, nth: (day, n) => addMonths(day, n * 12), near: (days) => days / 366 },
];
export const repeatOf = (e) => REPEATS.find((r) => r.value === e.repeats);

// How many days it covers.
export const eventLength = (e) => (e.end_date ? daysBetween(e.event_date, e.end_date) + 1 : 1);

// The event with the dates of its nth time (0 is the first).
const nthTime = (e, repeat, n) => {
  const event_date = repeat.nth(e.event_date, n);
  return { ...e, event_date, end_date: e.end_date ? addDays(event_date, eventLength(e) - 1) : null };
};
// A time at or before a day, close to it, to count on from.
const nearTime = (e, repeat, day) => Math.max(0, Math.floor(repeat.near(daysBetween(e.event_date, day) - eventLength(e))) - 1);

// The one that's on or comes next, as an event of its own; `first` is the event
// as saved. Its countdown starts countdown_days before it, or without those
// when the one before is over; never before that, or before the event's own
// countdown_from. The same object until it's
// over, so memoized parts don't redraw every second.
const current = new WeakMap();
export function currentTime(e, now = new Date()) {
  const repeat = repeatOf(e);
  if (!repeat) return e;
  const known = current.get(e);
  if (known && now < known.until && now >= known.since) return known.time;
  let n = nearTime(e, repeat, localDate(now));
  while (eventEnd(nthTime(e, repeat, n)) <= now) n += 1;
  const time = { ...nthTime(e, repeat, n), first: e };
  const before = n > 0 ? eventEnd(nthTime(e, repeat, n - 1)) : null;
  if (before) {
    const own = e.countdown_days == null ? before : localMoment(addDays(time.event_date, -e.countdown_days));
    time.countdown_from = new Date(Math.max(before, own, new Date(e.countdown_from))).toISOString();
  }
  current.set(e, { time, since: before ?? new Date(0), until: eventEnd(time) });
  return time;
}

// Every time it's on between two days.
export function eventTimes(e, from, to) {
  const repeat = repeatOf(e);
  if (!repeat) return [e];
  const times = [];
  for (let n = nearTime(e, repeat, from); ; n += 1) {
    const time = nthTime(e, repeat, n);
    if (time.event_date > to) return times;
    if ((time.end_date ?? time.event_date) >= from) times.push(time);
  }
}

// The start of the next one that hasn't started yet.
export function nextStart(e, now = new Date()) {
  const repeat = repeatOf(e);
  if (!repeat) return eventStart(e);
  let n = nearTime(e, repeat, localDate(now));
  while (eventStart(nthTime(e, repeat, n)) <= now) n += 1;
  return eventStart(nthTime(e, repeat, n));
}

const ordinal = (n) => n + { one: "st", two: "nd", few: "rd", other: "th" }[new Intl.PluralRules("en", { type: "ordinal" }).select(n)];
// "Every month on the 5th at 19:30".
export function repeatText(e) {
  const repeat = repeatOf(e);
  if (!repeat || !e.event_date) return "";
  const day = localMoment(e.event_date);
  const date = Number(e.event_date.slice(8));
  const on = {
    daily: "",
    weekly: ` on ${day.toLocaleDateString(undefined, { weekday: "long" })}`,
    monthly: ` on the ${ordinal(date)}${date > 28 ? " (or the month's last day)" : ""}`,
    yearly: ` on ${day.toLocaleDateString(undefined, { day: "numeric", month: "long" })}`,
  }[repeat.value];
  return `${repeat.every}${on}${e.event_time ? ` at ${e.event_time.slice(0, 5)}` : ""}`;
}

// When the countdown reaches zero.
export const eventStart = (e) => localMoment(e.event_date, e.event_time);

// When the event is over: its "to" time on its last day, or the end of that day.
export const eventEnd = (e) => (e.event_time && e.event_end_time
  ? localMoment(e.end_date || e.event_date, e.event_end_time)
  : localMoment(addDays(e.end_date || e.event_date, 1)));

// While a multi-day event is on: { day, of } (e.g. day 2 of 4), else null.
export function eventDay(e, now = new Date()) {
  if (!isMultiDay(e) || now < eventStart(e) || now >= eventEnd(e)) return null;
  const dayMs = 86400000;
  const day = Math.round((localMoment(localDate(now)) - localMoment(e.event_date)) / dayMs) + 1;
  const of = Math.round((localMoment(e.end_date) - localMoment(e.event_date)) / dayMs) + 1;
  return { day, of };
}

// "upcoming": the countdown hasn't started yet;
// "countdown": counting down to the start;
// "ongoing": started and not over yet (see eventEnd);
// "past": over.
export function eventStatus(e, now = new Date()) {
  if (now >= eventEnd(e)) return "past";
  if (now >= eventStart(e)) return "ongoing";
  if (now < new Date(e.countdown_from)) return "upcoming";
  return "countdown";
}

// Time left until `target`, split into parts (all zero once it has passed).
export function timeLeft(target, now = new Date()) {
  const ms = Math.max(0, target - now);
  const s = Math.floor(ms / 1000);
  return {
    done: ms === 0,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

// How far through its countdown an event is, 0–100. Once it has started:
// how far through the event itself (eventStart to eventEnd).
export function countdownProgress(e, now = new Date()) {
  const started = now >= eventStart(e);
  const from = started ? eventStart(e).getTime() : new Date(e.countdown_from).getTime();
  const to = started ? eventEnd(e).getTime() : eventStart(e).getTime();
  if (to <= from) return 100;
  return Math.min(100, Math.max(0, ((now - from) / (to - from)) * 100));
}

// "Countdown starts" choices in the event form, as an ISO timestamp.
export function countdownFromChoice(choice, customDate) {
  const today = localDate();
  if (choice === "now") return new Date().toISOString();
  if (choice === "tomorrow") return localMoment(addDays(today, 1)).toISOString();
  return localMoment(customDate || today).toISOString();
}

// "3d 4h", "5h 12m", "12m 30s" — a short form for one line.
export function shortLeft({ days, hours, minutes, seconds }) {
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m ${seconds}s`;
}

// "in 3 days", "2 days ago", "today" for a date relative to today.
export function daysFromToday(ymd, today = localDate()) {
  const diff = Math.round((localMoment(ymd) - localMoment(today)) / 86400000);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff === -1) return "yesterday";
  return diff > 0 ? `in ${diff} days` : `${-diff} days ago`;
}
