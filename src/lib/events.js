// Event timing. An event happens at event_date + event_time (local time);
// without a time it covers the whole day. Its countdown runs from
// countdown_from to the start of the event.
import { addDays, formatDate, formatTime, localDate } from "./date";

// A local Date for a YYYY-MM-DD date and optional "HH:MM[:SS]" time.
export function localMoment(ymd, time = null) {
  const [y, m, d] = ymd.split("-").map(Number);
  const [h = 0, min = 0] = time ? time.split(":").map(Number) : [];
  return new Date(y, m - 1, d, h, min);
}

// "Sat, 20 Dec · 18:30" (or just the date for an all-day event).
export const eventWhen = (e) =>
  e.event_time ? `${formatDate(e.event_date)} · ${formatTime(e.event_time)}` : formatDate(e.event_date);

// When the countdown reaches zero.
export const eventStart = (e) => localMoment(e.event_date, e.event_time);

// When the event counts as over: its time, or the end of its day.
export const eventEnd = (e) =>
  e.event_time ? eventStart(e) : localMoment(addDays(e.event_date, 1));

// "ongoing": the countdown is running (or it's the day of an all-day event);
// "upcoming": the countdown hasn't started yet; "past": the event is over.
export function eventStatus(e, now = new Date()) {
  if (now >= eventEnd(e)) return "past";
  if (now < new Date(e.countdown_from)) return "upcoming";
  return "ongoing";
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

// How far through its countdown an event is, 0–100.
export function countdownProgress(e, now = new Date()) {
  const from = new Date(e.countdown_from).getTime();
  const to = eventStart(e).getTime();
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
