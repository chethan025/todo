import { supabase } from "./supabase";

// Tasks whose date range covers the given YYYY-MM-DD date.
// "date" is the first day; "end_date" the last (null means a one-day task).
export function scheduledTasksOn(date) {
  return supabase
    .from("scheduled_tasks")
    .select("*")
    .lte("date", date)
    .or(`end_date.gte.${date},and(end_date.is.null,date.eq.${date})`)
    .order("date");
}

// "2026-12-10 → 2026-12-15" for a multi-day task, null for a one-day task.
export function rangeLabel(task) {
  const end = task.end_date ?? task.date;
  return end === task.date ? null : `${task.date} → ${end}`;
}
