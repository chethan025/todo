// Every Supabase query the app makes.
// Loaders return their data, or null if loading failed (the error is logged).
// Mutations return true on success; on failure they show an error and
// return false.
import { supabase } from "./supabase";
import { normalizeTag, tagCounts } from "./tags";
import { logLoadError, reportSaveError } from "./errors";
import { addDays } from "./date";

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

// A task with its done state changed locally, before the save returns
// (the database sets the real completed_at).
export const withDone = (t, done) => ({
  ...t,
  completed: done,
  completed_at: done ? t.completed_at ?? new Date().toISOString() : null,
});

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

/* ---------- Scheduled tasks and project todos ---------- */
// One table for both. "date" is the first day, "end_date" the last (null
// means a one-day task); both are null for an undated project todo.
// "due_date" is optional; "project_id" links a task to a project.

const TASK_FIELDS = "*, project:projects(id, name), notes:task_notes(count)";

// When a task belongs on the calendar: its first day if it has one,
// otherwise its due date.
export const taskDay = (t, after) =>
  (t.date && (!after || t.date > after) ? t.date : t.due_date) ?? t.date;

// Tasks whose date range covers the given day, or that are due that day.
export const loadScheduledOn = (date) =>
  load("scheduled tasks", supabase.from("scheduled_tasks").select(TASK_FIELDS)
    .or(`and(date.lte.${date},end_date.gte.${date}),and(date.eq.${date},end_date.is.null),due_date.eq.${date}`)
    .order("date", { nullsFirst: false }));

// Tasks starting, or due, after the given date, soonest first.
export async function loadUpcoming(after, limit = 100) {
  const data = await load("upcoming tasks", supabase.from("scheduled_tasks").select(TASK_FIELDS)
    .or(`date.gt.${after},due_date.gt.${after}`)
    .limit(limit));
  return data?.sort((a, b) => taskDay(a, after).localeCompare(taskDay(b, after))) ?? null;
}

// Fields for a new or edited task; empty dates become null.
function taskRow({ title, date, end_date, note, due_date, project_id, tags }) {
  const start = date || null;
  return {
    title,
    date: start,
    end_date: start ? end_date || start : null,
    note: note || null,
    due_date: due_date || null,
    project_id: project_id || null,
    tags: tags ?? [],
  };
}

export const addScheduled = (task) =>
  save("add the task", supabase.from("scheduled_tasks").insert([taskRow(task)]));

export const updateTask = (id, task) =>
  save("save the task", supabase.from("scheduled_tasks").update(taskRow(task)).eq("id", id));

// Saves a dragged order: row i gets sort_order i (only rows that changed).
export async function setSortOrders(table, orderedIds, rows) {
  const current = new Map(rows.map((r) => [r.id, r.sort_order]));
  const changed = orderedIds.filter((id, i) => current.get(id) !== i);
  const results = await Promise.all(changed.map((id) =>
    save("save the order", supabase.from(table).update({ sort_order: orderedIds.indexOf(id) }).eq("id", id))));
  return results.every(Boolean);
}

// Manual order: sort_order (dragged), then `fallback` for rows never dragged.
export const bySortOrder = (fallback, nullsFirst = false) => (a, b) => {
  const x = a.sort_order ?? null;
  const y = b.sort_order ?? null;
  if (x === null && y === null) return fallback(a, b);
  if (x === null) return nullsFirst ? -1 : 1;
  if (y === null) return nullsFirst ? 1 : -1;
  return x - y || fallback(a, b);
};

// Just the description (e.g. after ticking a "- [ ]" box in it).
export const setTaskNote = (id, note) =>
  save("save the task", supabase.from("scheduled_tasks").update({ note }).eq("id", id));

export const setScheduledDone = (id, done) =>
  save("update the task", supabase.from("scheduled_tasks")
    .update({ completed: done }).eq("id", id));

export const deleteScheduled = (id) =>
  save("delete the task", supabase.from("scheduled_tasks").delete().eq("id", id));

/* ---------- Projects ---------- */

// All projects, starred first, each with its tasks' done state.
export async function loadProjects() {
  const data = await load("projects", supabase.from("projects")
    .select("*, tasks:scheduled_tasks(id, completed)")
    .order("starred", { ascending: false })
    .order("created_at", { ascending: true }));
  return data?.map(({ tasks, ...p }) => ({
    ...p,
    total: tasks.length,
    done: tasks.filter((t) => t.completed).length,
  })) ?? null;
}

// Starred projects with their tasks, for the dashboard.
export async function loadStarredProjects() {
  const data = await load("starred projects", supabase.from("projects")
    .select("*, tasks:scheduled_tasks(id, title, completed, date, end_date, due_date, created_at)")
    .eq("starred", true)
    .order("created_at", { ascending: true }));
  return data?.filter((p) => !p.hidden) ?? null;
}

export const loadProjectTasks = (projectId) =>
  load("project todos", supabase.from("scheduled_tasks").select("*, notes:task_notes(count)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: true }));

// Returns the new project, or null on failure.
export async function addProject({ name, description }) {
  const { data, error } = await supabase.from("projects")
    .insert([{ name, description: description || null }])
    .select()
    .single();
  if (error) {
    reportSaveError("create the project", error);
    return null;
  }
  return data;
}

export const updateProject = (id, fields) =>
  save("save the project", supabase.from("projects").update(fields).eq("id", id));

// Also deletes the project's todos (on delete cascade).
export const deleteProject = (id) =>
  save("delete the project", supabase.from("projects").delete().eq("id", id));

/* ---------- Reminders (todos) ---------- */

// Counts across the whole app: scheduled + project tasks, and reminders.
async function countRows(table, doneOnly) {
  let q = supabase.from(table).select("id", { count: "exact", head: true });
  if (doneOnly) q = q.eq("completed", true);
  const { count, error } = await q;
  if (error) {
    logLoadError(`${table} count`, error);
    throw error;
  }
  return count ?? 0;
}

export async function loadTaskTotals() {
  try {
    const [tasks, tasksDone, reminders, remindersDone] = await Promise.all([
      countRows("scheduled_tasks"), countRows("scheduled_tasks", true),
      countRows("todos"), countRows("todos", true),
    ]);
    return {
      total: tasks + reminders,
      done: tasksDone + remindersDone,
      tasks, tasksDone, reminders, remindersDone,
    };
  } catch {
    return null;
  }
}

export const loadTodos = () =>
  load("reminders", supabase.from("todos").select("*")
    .order("created_at", { ascending: false }));

export const addTodo = ({ title, note }) =>
  save("add the reminder", supabase.from("todos").insert([{ title, note: note || null }]));

export const setTodoDone = (id, done) =>
  save("update the reminder", supabase.from("todos").update({ completed: done }).eq("id", id));

export const setTodoNote = (id, note) =>
  save("save the reminder", supabase.from("todos").update({ note }).eq("id", id));

export const deleteTodo = (id) =>
  save("delete the reminder", supabase.from("todos").delete().eq("id", id));

/* ---------- Events ---------- */
// An event has a date (and optional time) and a countdown that starts at
// countdown_from. See lib/events.js for ongoing / upcoming / past.

export const loadEvents = () =>
  load("events", supabase.from("events").select("*, notes:event_notes(count)")
    .order("event_date", { ascending: true })
    .order("event_time", { ascending: true, nullsFirst: true }));

function eventRow({ name, description, event_date, event_time, countdown_from }) {
  return {
    name,
    description: description || null,
    event_date,
    event_time: event_time || null,
    countdown_from,
  };
}

export const addEvent = (event) =>
  save("add the event", supabase.from("events").insert([eventRow(event)]));

export const updateEvent = (id, event) =>
  save("save the event", supabase.from("events").update(eventRow(event)).eq("id", id));

export const setEventDescription = (id, description) =>
  save("save the event", supabase.from("events").update({ description }).eq("id", id));

// Also deletes the event's notes (on delete cascade).
export const deleteEvent = (id) =>
  save("delete the event", supabase.from("events").delete().eq("id", id));

/* ---------- History ---------- */

// One entry per logged day, newest first: { date, done, total }.
function groupDays(rows) {
  const byDate = new Map();
  for (const r of rows) {
    const d = byDate.get(r.log_date) ?? { date: r.log_date, done: 0, total: 0 };
    d.total += 1;
    if (r.completed) d.done += 1;
    byDate.set(r.log_date, d);
  }
  return [...byDate.values()];
}

// One page of logged days (newest first) older than `before`, with
// done/total per day. Only reads the few rows those days need.
export async function loadHistoryPage(before, perPage = 5) {
  for (let limit = 100; ; limit *= 4) {
    let q = supabase.from("daily_routine_history")
      .select("log_date, completed")
      .order("log_date", { ascending: false })
      .limit(limit);
    if (before) q = q.lt("log_date", before);
    const rows = await load("history", q);
    if (!rows) return null;
    let days = groupDays(rows);
    const full = rows.length === limit;
    // The last day of a full read may be cut off: don't trust it.
    if (full) days = days.slice(0, -1);
    if (days.length > perPage || !full) {
      return { days: days.slice(0, perPage), hasMore: days.length > perPage || full };
    }
  }
}

// Done rate over the last 7 and 30 days.
export async function loadHistoryStats(today) {
  const rows = await load("history", supabase.from("daily_routine_history")
    .select("log_date, completed")
    .gt("log_date", addDays(today, -30))
    .lte("log_date", today));
  if (!rows) return null;
  const rate = (from) => {
    const r = rows.filter((x) => x.log_date > from);
    return { days: groupDays(r).length, pct: r.length ? Math.round((r.filter((x) => x.completed).length / r.length) * 100) : 0 };
  };
  return { week: rate(addDays(today, -7)), month: rate(addDays(today, -30)) };
}

export const loadHistoryDay = (date) =>
  load("history", supabase.from("daily_routine_history").select("*")
    .eq("log_date", date)
    .order("start_time"));

/* ---------- Task notes (project todos) ---------- */

export const noteCount = (t) => t.notes?.[0]?.count ?? 0;

// Dated notes on project todos (task_notes).
function notesApi(table, key) {
  return {
    load: (ownerId) =>
      load("notes", supabase.from(table).select("*")
        .eq(key, ownerId)
        .order("note_date", { ascending: false })
        .order("created_at", { ascending: false })),
    add: (ownerId, { body, note_date }) =>
      save("add the note", supabase.from(table).insert([{ [key]: ownerId, body, note_date }])),
    update: (id, { body, note_date }) =>
      save("save the note", supabase.from(table)
        .update({ body, note_date, updated_at: new Date().toISOString() })
        .eq("id", id)),
    remove: (id) =>
      save("delete the note", supabase.from(table).delete().eq("id", id)),
    // Pinning doesn't count as an edit (updated_at is left alone).
    pin: (id, pinned, sortOrder) =>
      save(pinned ? "pin the note" : "unpin the note", supabase.from(table)
        .update({ pinned, sort_order: sortOrder }).eq("id", id)),
  };
}

export const taskNotes = notesApi("task_notes", "task_id");
export const eventNotes = notesApi("event_notes", "event_id");
// Project notes: a title and optional details, newest change first.
export const projectNotes = {
  load: (projectId) =>
    load("project notes", supabase.from("project_notes").select("*")
      .eq("project_id", projectId)
      .order("updated_at", { ascending: false })),
  add: (projectId, { title, details }) =>
    save("add the note", supabase.from("project_notes").insert([{ project_id: projectId, title, details }])),
  update: (id, { title, details }) =>
    save("save the note", supabase.from("project_notes")
      .update({ title, details, updated_at: new Date().toISOString() })
      .eq("id", id)),
  remove: (id) =>
    save("delete the note", supabase.from("project_notes").delete().eq("id", id)),
  // Pinning doesn't count as an update (updated_at is left alone).
  pin: (id, pinned, sortOrder) =>
    save(pinned ? "pin the note" : "unpin the note", supabase.from("project_notes")
      .update({ pinned, sort_order: sortOrder }).eq("id", id)),
};

/* ---------- Search ---------- */

// Each table is searched per column with ILIKE (case-insensitive "contains").
// Hidden projects, and their todos and notes, are left out.
const likePattern = (q) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

async function searchTable(table, select, columns, q, extra = (query) => query) {
  const pattern = likePattern(q);
  const pages = await Promise.all(columns.map((col) =>
    load("search", extra(supabase.from(table).select(select).ilike(col, pattern)).limit(25))));
  const byId = new Map();
  for (const rows of pages) for (const r of rows ?? []) byId.set(r.id, r);
  return [...byId.values()];
}

const visible = (project) => !project?.hidden;

const TODO_SEARCH_FIELDS = "id, title, note, tags, date, end_date, due_date, completed, project_id, project:projects(id, name, hidden)";

// Every tag on todos outside hidden projects, with how many use it.
export async function loadAllTags() {
  const rows = await load("tags", supabase.from("scheduled_tasks")
    .select("tags, project:projects(hidden)").neq("tags", "{}").limit(2000));
  return rows ? tagCounts(rows.filter((r) => visible(r.project))) : null;
}

// "#tag" finds the todos with that tag; other searches also match tag names.
export async function search(q) {
  if (q.startsWith("#")) {
    const tag = normalizeTag(q);
    const rows = tag ? await load("search", supabase.from("scheduled_tasks").select(TODO_SEARCH_FIELDS)
      .contains("tags", [tag]).limit(100)) : [];
    const tasks = (rows ?? []).filter((t) => visible(t.project));
    return { projects: [], projectTodos: tasks.filter((t) => t.project_id), tasks: tasks.filter((t) => !t.project_id), reminders: [], routines: [], events: [], notes: [] };
  }
  const tag = normalizeTag(q);
  const [projects, textTasks, tagTasks, reminders, routines, events, projectNoteRows, taskNoteRows, eventNoteRows] = await Promise.all([
    searchTable("projects", "id, name, description, starred", ["name", "description"], q, (x) => x.eq("hidden", false)),
    searchTable("scheduled_tasks", TODO_SEARCH_FIELDS, ["title", "note"], q),
    tag ? load("search", supabase.from("scheduled_tasks").select(TODO_SEARCH_FIELDS).contains("tags", [tag]).limit(25)) : [],
    searchTable("todos", "id, title, note, completed", ["title", "note"], q),
    searchTable("daily_routines", "id, title, note", ["title", "note"], q),
    searchTable("events", "id, name, description, event_date, event_time, countdown_from", ["name", "description"], q),
    searchTable("project_notes", "id, title, details, updated_at, project:projects(id, name, hidden)", ["title", "details"], q),
    searchTable("task_notes", "id, body, note_date, task:scheduled_tasks(id, title, date, project_id, project:projects(id, name, hidden))", ["body"], q),
    searchTable("event_notes", "id, body, note_date, event:events(id, name)", ["body"], q),
  ]);
  const tasks = [...new Map([...textTasks, ...(tagTasks ?? [])].map((t) => [t.id, t])).values()];
  const visibleTasks = tasks.filter((t) => visible(t.project));
  return {
    projects,
    projectTodos: visibleTasks.filter((t) => t.project_id),
    tasks: visibleTasks.filter((t) => !t.project_id),
    reminders,
    routines,
    events: events.sort((a, b) => b.event_date.localeCompare(a.event_date)),
    notes: [
      ...projectNoteRows.filter((n) => n.project && visible(n.project))
        .map((n) => ({ id: n.id, kind: "project", title: n.title, text: n.details, project: n.project })),
      ...taskNoteRows.filter((n) => n.task && visible(n.task.project))
        .map((n) => ({ id: n.id, kind: "task", text: n.body, date: n.note_date, task: n.task, project: n.task.project })),
      ...eventNoteRows.filter((n) => n.event)
        .map((n) => ({ id: n.id, kind: "event", text: n.body, date: n.note_date, event: n.event })),
    ],
  };
}
