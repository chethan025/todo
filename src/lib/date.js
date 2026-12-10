// Today's date as YYYY-MM-DD in the user's local time zone.
// (toISOString() gives the UTC date, which is wrong for part of the day
// in any non-UTC time zone.)
export function localDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
