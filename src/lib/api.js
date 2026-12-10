// Every Supabase query the app makes.
// Loaders return their data, or null if loading failed (the error is logged).
// Mutations return true on success; on failure they show an error and
// return false.
import { supabase } from "./supabase";
import { logLoadError, reportSaveError } from "./errors";

async function load(what, query) {
  const { data, error } = await query;
  if (error) {
    logLoadError(what, error);
    return null;
  }
  return data;
}

async function save(what, query) {
  const { error } = await query;
  if (error) {
    reportSaveError(what, error);
    return false;
  }
  return true;
}

// Supabase returns at most 1000 rows per request; read a large table in pages.
async function loadAll(what, makeQuery, pageSize = 1000) {
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    const page = await load(what, makeQuery().range(from, from + pageSize - 1));
    if (!page) return null;
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

/* ---------- Daily routines ---------- */

// "completed" only counts if it was ticked today.
export async function loadDaily(today) {
  const data = await load(
    "daily routines",
    supabase.from("daily_routines").select("*").order("created_at", { ascending: true })
  );
  return data?.map((t) =>
    t.last_completed_date !== today ? { ...t, completed: false } : t
  ) ?? null;
}

export const addDaily = ({ title, start, end }) =>
  save("add the routine", supabase.from("daily_routines").insert([
    { title, "start-time": start || null, "end-time": end || null },
  ]));

export const setDailyDone = (id, done, today) =>
  save("update the routine", supabase.from("daily_routines")
    .update({ completed: done, last_completed_date: today })
    .eq("id", id));

export const updateDaily = (id, { title, start, end, note, next_day_reminder }) =>
  save("save the routine", supabase.from("daily_routines")
    .update({
      title,
      "start-time": start || null,
      "end-time": end || null,
      note: note || null,
      next_day_reminder: next_day_reminder || null,
    })
    .eq("id", id));

export const deleteDaily = (id) =>
  save("delete the routine", supabase.from("daily_routines").delete().eq("id", id));

/* ---------- Scheduled tasks ---------- */
// "date" is the first day, "end_date" the last (null means a one-day task).

export const loadScheduledOn = (date) =>
  load("scheduled tasks", supabase.from("scheduled_tasks").select("*")
    .lte("date", date)
    .or(`end_date.gte.${date},and(end_date.is.null,date.eq.${date})`)
    .order("date"));

// Tasks starting after the given date, soonest first.
export const loadUpcoming = (after, limit = 100) =>
  load("upcoming tasks", supabase.from("scheduled_tasks").select("*")
    .gt("date", after)
    .order("date")
    .limit(limit));

export const addScheduled = ({ title, date, end_date, note }) =>
  save("add the task", supabase.from("scheduled_tasks").insert([
    { title, date, end_date: end_date || date, note: note || null },
  ]));

export const setScheduledDone = (id, done) =>
  save("update the task", supabase.from("scheduled_tasks")
    .update({ completed: done }).eq("id", id));

export const deleteScheduled = (id) =>
  save("delete the task", supabase.from("scheduled_tasks").delete().eq("id", id));

/* ---------- Reminders (todos) ---------- */

export const loadTodos = () =>
  load("reminders", supabase.from("todos").select("*")
    .order("created_at", { ascending: false }));

export const addTodo = ({ title, note }) =>
  save("add the reminder", supabase.from("todos").insert([{ title, note: note || null }]));

export const setTodoDone = (id, done) =>
  save("update the reminder", supabase.from("todos").update({ completed: done }).eq("id", id));

export const deleteTodo = (id) =>
  save("delete the reminder", supabase.from("todos").delete().eq("id", id));

/* ---------- History ---------- */

// One entry per logged day, newest first: { date, done, total }.
export async function loadHistoryDays() {
  const rows = await loadAll("history", () =>
    supabase.from("daily_routine_history")
      .select("log_date, completed")
      .order("log_date", { ascending: false })
      .order("id")
  );
  if (!rows) return null;
  const byDate = new Map();
  for (const r of rows) {
    const d = byDate.get(r.log_date) ?? { date: r.log_date, done: 0, total: 0 };
    d.total += 1;
    if (r.completed) d.done += 1;
    byDate.set(r.log_date, d);
  }
  return [...byDate.values()];
}

export const loadHistoryDay = (date) =>
  load("history", supabase.from("daily_routine_history").select("*")
    .eq("log_date", date)
    .order("start_time"));
