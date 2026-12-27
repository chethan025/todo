// Dates are handled as YYYY-MM-DD strings in the user's local time zone.
// (toISOString() gives the UTC date, which is wrong for part of the day
// in any non-UTC time zone.)
export function localDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Parse a YYYY-MM-DD string as a local date (new Date("2026-12-10") is UTC).
function parse(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(ymd, n) {
  const d = parse(ymd);
  d.setDate(d.getDate() + n);
  return localDate(d);
}

// The same day n months on (the 31st becomes the month's last day).
export function addMonths(ymd, n) {
  const [y, m, d] = ymd.split("-").map(Number);
  const last = new Date(y, m + n, 0).getDate();
  return localDate(new Date(y, m - 1 + n, Math.min(d, last)));
}

// "Thu, 10 Dec" (with the year only when it isn't the current one).
export function formatDate(ymd, { weekday = true } = {}) {
  const d = parse(ymd);
  const opts = { day: "numeric", month: "short" };
  if (weekday) opts.weekday = "short";
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString(undefined, opts);
}

// "Today", "Tomorrow", "Yesterday" or a formatted date.
export function relativeDay(ymd, today = localDate()) {
  if (ymd === today) return "Today";
  if (ymd === addDays(today, 1)) return "Tomorrow";
  if (ymd === addDays(today, -1)) return "Yesterday";
  return formatDate(ymd);
}

// "07:30:00" -> "07:30"; empty -> "".
export function formatTime(t) {
  return t ? t.slice(0, 5) : "";
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// Whole days from `from` to `to` (both YYYY-MM-DD).
export const daysBetween = (from, to) => Math.round((parse(to) - parse(from)) / 86400000);

// The one way dates are written in lists: "Today", "Tomorrow",
// "Yesterday", "In 3 days", "3 days ago" within a week, otherwise "Dec 24"
// (in the reader's locale; with the year when it isn't this year).
export function shortDate(ymd, today = localDate()) {
  const n = daysBetween(today, ymd);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n > 1 && n < 7) return `In ${n} days`;
  if (n < -1 && n > -7) return `${-n} days ago`;
  return formatDate(ymd, { weekday: false });
}

// "Due today", "Due in 3 days", "Due Dec 24".
export function dueText(due, today = localDate()) {
  const rel = shortDate(due, today);
  return `Due ${/^(Today|Tomorrow|Yesterday|In )/.test(rel) ? rel[0].toLowerCase() + rel.slice(1) : rel}`;
}

// "07:30" or "07:30:00" -> minutes since midnight, and back; none -> null.
export const minutes = (t) => { if (!t) return null; const [h, m] = t.split(":").map(Number); return h * 60 + m; };
export const timeOf = (n) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/* A task's dates and times. task_time and task_end_time are its hours, the
   same on each of its days; on the last day the second is when it's due. */
export const isOneDay = (t) => !t.date || !t.due_date || t.due_date <= t.date;

// After its dates changed: no times without a day.
export function keepTimes(t) {
  if (!t.date && !t.due_date) return { task_time: "", task_end_time: "" };
  return { task_time: formatTime(t.task_time), task_end_time: formatTime(t.task_end_time) };
}

// The moment a task is due: its last day at its "to" time (a one-day task
// with only a "from": that). null without a time.
export function dueMoment(t) {
  const day = t.due_date || t.date;
  const at = minutes(t.task_end_time || (isOneDay(t) ? t.task_time : null));
  if (!day || at === null) return null;
  const d = parse(day);
  d.setHours(Math.floor(at / 60), at % 60);
  return d;
}

// A task's hours: "10:00 – 12:00", "10:00", "by 12:00" or "".
export function hoursText(t) {
  const from = formatTime(t.task_time);
  const to = formatTime(t.task_end_time);
  if (!from) return to && `by ${to}`;
  return to ? `${from} – ${to}` : from;
}

// A task's dates as one "start → due" span: "Dec 21 → Dec 24", "Today",
// "Due Dec 24" (no start), or null when it has neither. With its times:
// "Dec 21 → Dec 24, 10:00 – 17:00", "Today, 10:00 – 12:00".
export function taskDateText(t, today = localDate()) {
  if (!t.date && !t.due_date) return null;
  if (isOneDay(t)) return withHours(t.date ? shortDate(t.date, today) : dueText(t.due_date, today), t);
  return withHours(`${shortDate(t.date, today)} → ${shortDate(t.due_date, today)}`, t);
}
const withHours = (text, t) => [text, hoursText(t)].filter(Boolean).join(", ");

// "Completed today", "Completed 9 Dec", or "Completed" when the time
// wasn't recorded (tasks finished before it was tracked).
// "<label> today", "<label> yesterday", "<label> 9 Dec" for a timestamp.
function dayLabel(label, ts, today) {
  const d = localDate(new Date(ts));
  if (d === today) return `${label} today`;
  if (d === addDays(today, -1)) return `${label} yesterday`;
  return `${label} ${formatDate(d, { weekday: false })}`;
}

export function completedText(completedAt, today = localDate()) {
  return completedAt ? dayLabel("Completed", completedAt, today) : "Completed";
}

export const updatedText = (ts, today = localDate()) => dayLabel("Updated", ts, today);

// A moment with its time, for small print: "12 Dec 2026, 10:30".
export const stampText = (ts) =>
  new Date(ts).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
