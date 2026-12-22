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

// "Tomorrow" -> "Tomorrow, 14:00" when there's a time.
export const withTime = (text, time) => (time ? `${text}, ${formatTime(time)}` : text);

// A task's dates as one "start → due" span: "Dec 21 → Dec 24", "Today",
// "Due Dec 24" (no start), or null when it has neither. Its time comes last:
// "Dec 21 → Dec 24, 14:00".
export function taskDateText(t, today = localDate()) {
  const due = t.due_date || (t.end_date && t.end_date !== t.date ? t.end_date : "");
  if (!t.date && !due) return null;
  if (!t.date) return withTime(dueText(due, today), t.task_time);
  if (!due || due === t.date) return withTime(shortDate(t.date, today), t.task_time);
  return withTime(`${shortDate(t.date, today)} → ${shortDate(due, today)}`, t.task_time);
}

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
