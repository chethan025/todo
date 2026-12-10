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

// "10 Dec – 15 Dec" for a range, "10 Dec" for one day, null if undated.
export function taskDateText(t) {
  if (!t.date) return null;
  const from = formatDate(t.date, { weekday: false });
  return t.end_date && t.end_date !== t.date ? `${from} – ${formatDate(t.end_date, { weekday: false })}` : from;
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
