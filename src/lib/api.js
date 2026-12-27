// Every Supabase query the app makes.
// Loaders return their data, or null if loading failed (the error is logged).
// Mutations return true on success; on failure they show an error and
// return false. Each saved change can be undone (lib/undo.js).
// Hidden projects' todos are left out everywhere except the project itself.
import { supabase } from "./supabase";
import { normalizeTag, tagCounts } from "./tags";
import { logLoadError, reportSaveError } from "./errors";
import { addDays } from "./date";
import { record } from "./undo";
import { doneFields, statusFields } from "./status";
import { plainText } from "./text";

// A title for a toast: Markdown stripped, cut to 40 characters.
const plainTitle = (md) => { const t = plainText(md ?? ""); return t.length > 40 ? `${t.slice(0, 39)}…` : t; };

// Two parts of a page asking for the same thing at once (e.g. the dashboard's
// two event cards, or the header and dashboard both wanting your profile)
// share one request.
const inFlight = new Map();
function shared(key, run) {
  if (!inFlight.has(key)) {
    inFlight.set(key, run().finally(() => setTimeout(() => inFlight.delete(key), 0)));
  }
  return inFlight.get(key);
}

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
  ...doneFields(t, done),
  completed_at: done ? t.completed_at ?? new Date().toISOString() : null,
});

// A task with a new status, as the database will have it (see statusFields).
export const withStatus = (t, status) => {
  const next = { ...t, ...statusFields(t, status) };
  return next.completed === t.completed ? next : withDone(next, next.completed);
};

/* ---------- Undoable changes ---------- */

// Rows deleted along with a row (on delete cascade), child tables last.
const CASCADE = {
  projects: [["scheduled_tasks", "project_id"], ["project_notes", "project_id"]],
  scheduled_tasks: [["task_notes", "task_id"]],
  events: [["event_notes", "event_id"]],
};

// The rows with these ids and every row that cascades from them, as
// [{ table, rows }] in an order they can be inserted back. null on failure.
async function snapshot(table, ids, column = "id") {
  if (!ids.length) return [];
  const { data, error } = await supabase.from(table).select("*").in(column, ids);
  if (error) {
    logLoadError(`${table} (for undo)`, error);
    return null;
  }
  const parts = [{ table, rows: data }];
  for (const [child, key] of CASCADE[table] ?? []) {
    const sub = await snapshot(child, data.map((r) => r.id), key);
    if (!sub) return null;
    parts.push(...sub);
  }
  return parts;
}

// Columns the database computes; they can't be inserted.
const GENERATED = { scheduled_tasks: ["note_preview", "checklist_done", "checklist_total"] };
const insertable = (table, rows) => (GENERATED[table]
  ? rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !GENERATED[table].includes(k))))
  : rows);

async function restore(parts) {
  if (!parts) return false;
  for (const { table, rows } of parts) {
    if (rows.length && !(await save("restore it", supabase.from(table).insert(insertable(table, rows))))) return false;
  }
  return true;
}

const removeRows = (table, ids) => save("undo it", supabase.from(table).delete().in("id", ids));

// Inserts rows; returns the new rows, or null on failure. Undo deletes
// them (with anything added to them since); redo puts them all back.
async function insertTracked(table, rows, what, label) {
  const { data, error } = await supabase.from(table).insert(rows).select();
  if (error) {
    reportSaveError(what, error);
    return null;
  }
  const ids = data.map((r) => r.id);
  let saved = null;
  record({
    label,
    undo: async () => {
      saved = await snapshot(table, ids);
      return saved ? removeRows(table, ids) : false;
    },
    redo: () => restore(saved),
  });
  return data;
}

// Deletes a row (and what cascades from it), keeping a copy to undo with.
async function deleteTracked(table, id, what, label) {
  let saved = await snapshot(table, [id]);
  if (!(await save(what, supabase.from(table).delete().eq("id", id)))) return false;
  if (saved) {
    record({
      label,
      undo: () => restore(saved),
      redo: async () => {
        saved = await snapshot(table, [id]);
        return saved ? removeRows(table, [id]) : false;
      },
    }, { withToast: true });
  }
  return true;
}

const pick = (row, keys) => Object.fromEntries(keys.map((k) => [k, row[k] ?? null]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Updates a row; undo puts back the old values of the changed fields
// (and of `extra` fields, e.g. completed_at, which a trigger sets).
// Reads only the columns being changed (a column with a "-" in its name
// can't be listed, so those tables read the whole row).
const columnList = (keys) => (keys.some((k) => k.includes("-")) ? "*" : keys.join(","));

async function updateTracked(table, id, fields, what, label, extra = [], recordOptions = {}) {
  const { data: before } = await supabase.from(table)
    .select(columnList([...Object.keys(fields), ...extra])).eq("id", id).maybeSingle();
  if (!(await save(what, supabase.from(table).update(fields).eq("id", id)))) return false;
  if (before) {
    const keys = Object.keys(fields);
    const old = pick(before, [...keys, ...extra]);
    if (!same(pick(before, keys), pick(fields, keys))) {
      let redoFields = fields;
      record({
        label,
        undo: async () => {
          // Keep the trigger-set fields of the new state for redo.
          const { data: now } = extra.length
            ? await supabase.from(table).select(columnList(extra)).eq("id", id).maybeSingle()
            : { data: null };
          if (now) redoFields = { ...fields, ...pick(now, extra) };
          return save("undo it", supabase.from(table).update(old).eq("id", id));
        },
        redo: () => save("redo it", supabase.from(table).update(redoFields).eq("id", id)),
      }, recordOptions);
    }
  }
  return true;
}

const DONE_FIELDS = ["completed_at"];

/* ---------- Your profile (the profiles table) ---------- */
// One row per user, made when the invite is accepted: name and quotes.

/* ---------- Invitation requests (landing page) ---------- */
// Anyone, signed in or not, can ask for an invitation; nobody can read the
// requests back through the API. Returns "sent", "duplicate" (this address
// already has an open request) or "error".
export async function requestInvitation({ name, email, message }) {
  const { error } = await supabase.from("invitation_requests").insert({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    message: message?.trim() || null,
  });
  if (!error) return "sent";
  if (error.code === "23505") return "duplicate";
  logLoadError("the invitation request", error);
  return "error";
}

export const loadProfile = (userId) => shared(`profile:${userId}`, () =>
  load("your profile", supabase.from("profiles").select("*").eq("id", userId).maybeSingle()));

export const updateProfile = (userId, fields) =>
  save("save your profile", supabase.from("profiles")
    .update({ ...fields, updated_at: new Date().toISOString() }).eq("id", userId));

/* ---------- Hidden projects ---------- */

// Ids of hidden projects ([] if none, null on failure).
async function hiddenProjectIds() {
  const data = await load("hidden projects", supabase.from("projects").select("id").eq("hidden", true));
  return data?.map((p) => p.id) ?? null;
}

const notHidden = (t) => !t.project?.hidden;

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

export const addDaily = async ({ title, start, end }) =>
  !!(await insertTracked("daily_routines", [
    { title, "start-time": start || null, "end-time": end || null },
  ], "add the routine", "Routine added"));

export const setDailyDone = (id, done, today) =>
  updateTracked("daily_routines", id, { completed: done, last_completed_date: today },
    "update the routine", done ? "Routine ticked" : "Routine unticked");

export const updateDaily = (id, { title, start, end, note, next_day_reminder }) =>
  updateTracked("daily_routines", id, {
    title,
    "start-time": start || null,
    "end-time": end || null,
    note: note || null,
    next_day_reminder: next_day_reminder || null,
  }, "save the routine", "Routine edited");

export const deleteDaily = (id) =>
  deleteTracked("daily_routines", id, "delete the routine", "Routine deleted");

/* ---------- Scheduled tasks and project todos ---------- */
// One table for both. "date" is the first day, "end_date" the last (null
// means a one-day task); both are null for an undated project todo.
// "due_date" is optional; "project_id" links a task to a project.
// "task_time" and "task_end_time" are optional: its hours, the same on each
// of its days.

// Lists don't load the full description (often several KB): just the first
// 280 characters (note_preview) and its checklist counts, which the
// database keeps up to date. The description itself is loaded when a task
// is opened (loadTaskNote).
const LIST_FIELDS = "id, title, status, date, end_date, due_date, task_time, task_end_time, completed, completed_at, created_at, project_id, sort_order, tags, note_preview, checklist_done, checklist_total, notes:task_notes(count)";
const TASK_FIELDS = `${LIST_FIELDS}, project:projects(id, name, hidden, color, icon)`;

// { done, total } of a list row's checklist, or null.
export const taskChecklist = (t) => (t.checklist_total ? { done: t.checklist_done, total: t.checklist_total } : null);

// The full description of one task ("" if it has none), or null on failure.
export async function loadTaskNote(id) {
  const data = await load("the description", supabase.from("scheduled_tasks").select("note").eq("id", id).maybeSingle());
  return data ? data.note ?? "" : null;
}

// Dated tasks in order of their start ("from") date, soonest first; a task
// with only a due date counts from that. Ties: due date, then time (tasks
// without one last), then oldest first.
const startOf = (t) => t.date ?? t.due_date ?? "9999-12-31";
const timeOfDay = (t) => t.task_time ?? t.task_end_time ?? "99";
const byTime = (a, b) => timeOfDay(a).localeCompare(timeOfDay(b));
export const byStartDate = (a, b) =>
  startOf(a).localeCompare(startOf(b))
  || (a.due_date ?? "9999-12-31").localeCompare(b.due_date ?? "9999-12-31")
  || byTime(a, b)
  || a.created_at.localeCompare(b.created_at);

// When a task belongs on the calendar: its first day if it has one,
// otherwise its due date.
export const taskDay = (t, after) =>
  (t.date && (!after || t.date > after) ? t.date : t.due_date) ?? t.date;

// Tasks whose date range covers the given day, or that are due that day,
// in order of their start date (not those of hidden projects).
export async function loadScheduledOn(date) {
  const data = await load("scheduled tasks", supabase.from("scheduled_tasks").select(TASK_FIELDS)
    .or(`and(date.lte.${date},end_date.gte.${date}),and(date.eq.${date},end_date.is.null),due_date.eq.${date}`)
    .order("date", { nullsFirst: false }));
  return data?.filter(notHidden).sort(byStartDate) ?? null;
}

// Tasks on any day from `from` to `to` (both included), for the calendar
// (not those of hidden projects).
export async function loadTasksBetween(from, to) {
  const data = await load("the calendar's tasks", supabase.from("scheduled_tasks").select(TASK_FIELDS)
    .or(`and(date.lte.${to},end_date.gte.${from}),and(date.gte.${from},date.lte.${to},end_date.is.null),and(due_date.gte.${from},due_date.lte.${to})`)
    .limit(1000));
  return data?.filter(notHidden).sort(byStartDate) ?? null;
}

// Open tasks whose due date (or, with none, last day) is before the given
// day, oldest first (not those of hidden projects).
export async function loadOverdue(today) {
  const data = await load("overdue tasks", supabase.from("scheduled_tasks").select(TASK_FIELDS)
    .eq("completed", false)
    .or(`due_date.lt.${today},and(due_date.is.null,end_date.lt.${today})`)
    .limit(100));
  const day = (t) => t.due_date ?? t.end_date ?? t.date;
  return data?.filter(notHidden).sort((a, b) => day(a).localeCompare(day(b))) ?? null;
}

// Tasks ticked off on the given day (local time), latest first (not
// those of hidden projects).
export async function loadCompletedOn(day) {
  const from = new Date(`${day}T00:00:00`).toISOString();
  const to = new Date(`${addDays(day, 1)}T00:00:00`).toISOString();
  const data = await load("completed tasks", supabase.from("scheduled_tasks").select(TASK_FIELDS)
    .eq("completed", true).gte("completed_at", from).lt("completed_at", to)
    .order("completed_at", { ascending: false }).limit(200));
  return data?.filter(notHidden) ?? null;
}

// Tasks starting, or due, after the given date, soonest first (not those
// of hidden projects).
export async function loadUpcoming(after, limit = 100) {
  const data = await load("upcoming tasks", supabase.from("scheduled_tasks").select(TASK_FIELDS)
    .or(`date.gt.${after},due_date.gt.${after}`)
    .limit(limit * 2));
  return data?.filter(notHidden)
    .sort((a, b) => taskDay(a, after).localeCompare(taskDay(b, after)) || byTime(a, b))
    .slice(0, limit) ?? null;
}

// Fields for a new or edited task; empty dates become null.
// A task runs from its start (date) to its due date. end_date mirrors the
// due date (or the start, for a one-day task) so day queries can use it.
function taskRow({ title, status, date, note, due_date, task_time, task_end_time, project_id, tags }) {
  const start = date || null;
  const due = due_date || null;
  return {
    title,
    status: status || null,
    date: start,
    end_date: start ? (due && due >= start ? due : start) : null,
    note: note || null,
    due_date: due,
    task_time: (start || due) && task_time ? task_time : null, // times need a day
    task_end_time: (start || due) && task_end_time ? task_end_time : null,
    project_id: project_id || null,
    tags: tags ?? [],
  };
}

// Changes only some fields of a task (e.g. from the task editor), so an
// unloaded description is never overwritten. Changing the start or due
// date keeps end_date in step (see taskRow).
export function patchTask(task, fields, label = "Task edited") {
  const next = { ...fields };
  if ("date" in fields || "due_date" in fields) {
    const start = ("date" in fields ? fields.date : task.date) || null;
    const due = ("due_date" in fields ? fields.due_date : task.due_date) || null;
    next.date = start;
    next.due_date = due;
    next.end_date = start ? (due && due >= start ? due : start) : null;
  }
  for (const k of ["task_time", "task_end_time"]) if (k in fields) next[k] = fields[k] || null;
  if ("status" in fields) Object.assign(next, statusFields(task, fields.status));
  if ("tags" in fields) next.tags = fields.tags ?? [];
  if ("note" in fields) next.note = fields.note || null;
  if ("project_id" in fields) next.project_id = fields.project_id || null;
  return updateTracked("scheduled_tasks", task.id, next, "save the task", label, DONE_FIELDS);
}

const taskLabel = (task, verb) => `${task.project_id ? "Todo" : "Task"} ${verb}`;

export const addScheduled = async (task) =>
  !!(await insertTracked("scheduled_tasks", [taskRow(task)], "add the task", taskLabel(task, "added")));

export const updateTask = (id, task) =>
  updateTracked("scheduled_tasks", id, taskRow(task), "save the task", taskLabel(task, "edited"));

// Sets a todo's status (null = none). Picking Launched ticks it; Completed
// leaves the tick as it is (see statusFields).
export const setTaskStatus = (task, status) =>
  updateTracked("scheduled_tasks", task.id, statusFields(task, status), "save the status", "Status changed", DONE_FIELDS);

// Saves a dragged order: row i gets sort_order i (only rows that changed).
export async function setSortOrders(table, orderedIds, rows) {
  const current = new Map(rows.map((r) => [r.id, r.sort_order ?? null]));
  const changed = orderedIds.filter((id, i) => current.get(id) !== i);
  const apply = (orderOf) => Promise.all(changed.map((id) =>
    save("save the order", supabase.from(table).update({ sort_order: orderOf(id) }).eq("id", id))))
    .then((results) => results.every(Boolean));
  const ok = await apply((id) => orderedIds.indexOf(id));
  if (ok && changed.length) {
    record({
      label: "Order changed",
      undo: () => apply((id) => current.get(id)),
      redo: () => apply((id) => orderedIds.indexOf(id)),
    });
  }
  return ok;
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
  updateTracked("scheduled_tasks", id, { note }, "save the task", "Description edited");

// Ticks or unticks a task (and moves its status along, see doneFields).
// Completing shows a toast with Undo.
export const setScheduledDone = (task, done) =>
  updateTracked("scheduled_tasks", task.id, doneFields(task, done), "update the task",
    done ? `Completed "${plainTitle(task.title)}"` : "Task reopened", DONE_FIELDS, { withToast: done });

export const deleteScheduled = (id) =>
  deleteTracked("scheduled_tasks", id, "delete the task", "Task deleted");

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
    .select("*, tasks:scheduled_tasks(id, title, status, completed, date, end_date, due_date, task_time, task_end_time, created_at)")
    .eq("starred", true)
    .order("created_at", { ascending: true }));
  return data?.filter((p) => !p.hidden) ?? null;
}

export const loadProjectTasks = (projectId) =>
  load("project todos", supabase.from("scheduled_tasks").select(LIST_FIELDS)
    .eq("project_id", projectId)
    .order("created_at", { ascending: true }));

// Returns the new project, or null on failure.
export async function addProject({ name, description, color, icon }) {
  const rows = await insertTracked("projects", [{ name, description: description || null, color: color || null, icon: icon || null }],
    "create the project", "Project created");
  return rows?.[0] ?? null;
}

function projectLabel(fields) {
  if ("hidden" in fields) return fields.hidden ? "Project hidden" : "Project shown";
  if ("starred" in fields) return fields.starred ? "Project starred" : "Project unstarred";
  return "Project edited";
}

export const updateProject = (id, fields) =>
  updateTracked("projects", id, fields, "save the project", projectLabel(fields));

// Also deletes the project's todos and notes (on delete cascade); undo
// brings them all back.
export const deleteProject = (id) =>
  deleteTracked("projects", id, "delete the project", "Project deleted");

/* ---------- Reminders (todos) ---------- */

// Counts across the whole app: scheduled + project tasks, and reminders.
// hiddenIds: leave out the tasks of these (hidden) projects.
async function countRows(table, doneOnly, hiddenIds = []) {
  let q = supabase.from(table).select("id", { count: "exact", head: true });
  if (doneOnly) q = q.eq("completed", true);
  if (hiddenIds.length) q = q.or(`project_id.is.null,project_id.not.in.(${hiddenIds.join(",")})`);
  const { count, error } = await q;
  if (error) {
    logLoadError(`${table} count`, error);
    throw error;
  }
  return count ?? 0;
}

export async function loadTaskTotals() {
  try {
    const hidden = await hiddenProjectIds();
    if (!hidden) return null;
    const [tasks, tasksDone, reminders, remindersDone] = await Promise.all([
      countRows("scheduled_tasks", false, hidden), countRows("scheduled_tasks", true, hidden),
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

export const addTodo = async ({ title, note }) =>
  !!(await insertTracked("todos", [{ title, note: note || null }], "add the reminder", "Reminder added"));

export const setTodoDone = (task, done) =>
  updateTracked("todos", task.id, { completed: done }, "update the reminder",
    done ? `Completed "${plainTitle(task.title)}"` : "Reminder reopened", DONE_FIELDS, { withToast: done });

export const updateTodo = (id, { title, note }) =>
  updateTracked("todos", id, { title, note: note || null }, "save the reminder", "Reminder edited");

export const setTodoNote = (id, note) =>
  updateTracked("todos", id, { note }, "save the reminder", "Reminder edited");

export const deleteTodo = (id) =>
  deleteTracked("todos", id, "delete the reminder", "Reminder deleted");

/* ---------- Events ---------- */
// An event has a date (and optional times, from and to) and a countdown that starts at
// countdown_from. See lib/events.js for upcoming / countdown / ongoing / past.

export const loadEvents = () => shared("events", () =>
  load("events", supabase.from("events").select("*, notes:event_notes(count), type:event_types(id, user_id, name, color, icon, animation, amount, plays, card)")
    .order("event_date", { ascending: true })
    .order("event_time", { ascending: true, nullsFirst: true })));

function eventRow({ name, description, event_date, end_date, event_time, event_end_time, repeats, countdown_from, countdown_days, type_id }) {
  return {
    name,
    description: description || null,
    event_date,
    end_date: end_date && end_date !== event_date ? end_date : null,
    event_time: event_time || null,
    event_end_time: (event_time && event_end_time) || null,
    repeats: repeats || null,
    countdown_from,
    countdown_days: countdown_days ?? null,
    type_id: type_id || null,
  };
}

export const addEvent = async (event) =>
  !!(await insertTracked("events", [eventRow(event)], "add the event", "Event added"));

export const updateEvent = (id, event) =>
  updateTracked("events", id, eventRow(event), "save the event", "Event edited");

export const setEventDescription = (id, description) =>
  updateTracked("events", id, { description }, "save the event", "Event edited");

// Also deletes the event's notes (on delete cascade); undo brings them back.
export const deleteEvent = (id) =>
  deleteTracked("events", id, "delete the event", "Event deleted");

/* ---------- Event types ---------- */
// The app's own types (no user_id, read-only) first, then yours.

export const loadEventTypes = () =>
  load("event types", supabase.from("event_types").select("*")
    .order("sort_order", { ascending: true, nullsFirst: false }).order("created_at", { ascending: true }));

export const addEventType = async (type) =>
  !!(await insertTracked("event_types", [type], "add the event type", "Event type added"));

export const updateEventType = (id, type) =>
  updateTracked("event_types", id, type, "save the event type", "Event type edited");

// Its events stay, without a type; undo gives it back to them.
export async function deleteEventType(id) {
  const events = await load("the type's events", supabase.from("events").select("id").eq("type_id", id));
  const saved = events && await snapshot("event_types", [id]);
  if (!(await save("delete the event type", supabase.from("event_types").delete().eq("id", id)))) return false;
  if (saved) {
    const ids = events.map((e) => e.id);
    record({
      label: "Event type deleted",
      undo: async () => (await restore(saved))
        && (!ids.length || save("undo it", supabase.from("events").update({ type_id: id }).in("id", ids))),
      redo: () => removeRows("event_types", [id]),
    }, { withToast: true });
  }
  return true;
}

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

// Tasks and reminders completed since `from` (a YYYY-MM-DD day, local
// time), newest first, for the weekly summary.
export async function loadCompletedSince(from) {
  const since = new Date(`${from}T00:00:00`).toISOString();
  const [tasks, reminders] = await Promise.all([
    load("completed tasks", supabase.from("scheduled_tasks")
      .select("id, title, completed_at, project_id, project:projects(id, name, hidden, color, icon)")
      .eq("completed", true).gte("completed_at", since).order("completed_at", { ascending: false }).limit(500)),
    load("completed reminders", supabase.from("todos")
      .select("id, title, completed_at")
      .eq("completed", true).gte("completed_at", since).order("completed_at", { ascending: false }).limit(500)),
  ]);
  if (!tasks || !reminders) return null;
  return [
    ...tasks.filter(notHidden).map((t) => ({ ...t, kind: "task" })),
    ...reminders.map((t) => ({ ...t, kind: "reminder" })),
  ].sort((a, b) => b.completed_at.localeCompare(a.completed_at));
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
    add: async (ownerId, { body, note_date }) =>
      !!(await insertTracked(table, [{ [key]: ownerId, body, note_date }], "add the note", "Note added")),
    update: (id, { body, note_date }) =>
      updateTracked(table, id, { body, note_date, updated_at: new Date().toISOString() },
        "save the note", "Note edited"),
    remove: (id) => deleteTracked(table, id, "delete the note", "Note deleted"),
    // Pinning doesn't count as an edit (updated_at is left alone).
    pin: (id, pinned, sortOrder) =>
      updateTracked(table, id, { pinned, sort_order: sortOrder },
        pinned ? "pin the note" : "unpin the note", pinned ? "Note pinned" : "Note unpinned"),
  };
}

export const taskNotes = notesApi("task_notes", "task_id");
export const eventNotes = notesApi("event_notes", "event_id");
// Notes (the project_notes table): a title, optional details and tags, and
// optionally a project. A project shows its own notes; the Notes page
// shows every note except those of hidden projects. Newest change first.
// Lists leave out the details (they can be long); a note's details load
// when it's opened (loadDetails).
const NOTE_FIELDS = "id, title, tags, project_id, pinned, sort_order, created_at, updated_at, project:projects(id, name, hidden, color, icon)";
// Details are written only when given, so saving a note from a list
// (which has no details loaded) never clears them.
const noteRow = ({ title, tags, project_id, ...rest }) => ({
  title, tags: tags ?? [], project_id: project_id || null,
  ...("details" in rest ? { details: rest.details || null } : {}),
});
export const projectNotes = {
  // projectId: that project's notes; null: every note (the Notes page).
  load: async (projectId = null) => {
    let q = supabase.from("project_notes").select(NOTE_FIELDS);
    if (projectId) q = q.eq("project_id", projectId);
    const data = await load("notes", q.order("updated_at", { ascending: false }));
    return projectId ? data : data?.filter(notHidden) ?? null;
  },
  // One note's details ("" if it has none), or null on failure.
  loadDetails: async (id) => {
    const data = await load("the note", supabase.from("project_notes").select("details").eq("id", id).maybeSingle());
    return data ? data.details ?? "" : null;
  },
  add: async (note) =>
    !!(await insertTracked("project_notes", [noteRow(note)], "add the note", "Note added")),
  update: (id, note) =>
    updateTracked("project_notes", id, { ...noteRow(note), updated_at: new Date().toISOString() },
      "save the note", "Note edited"),
  remove: (id) => deleteTracked("project_notes", id, "delete the note", "Note deleted"),
  // Pinning doesn't count as an update (updated_at is left alone).
  pin: (id, pinned, sortOrder) =>
    updateTracked("project_notes", id, { pinned, sort_order: sortOrder },
      pinned ? "pin the note" : "unpin the note", pinned ? "Note pinned" : "Note unpinned"),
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

const NOTE_SEARCH_FIELDS = "id, title, details, tags, updated_at, project:projects(id, name, hidden)";
const TODO_SEARCH_FIELDS = "id, title, status, note, tags, date, end_date, due_date, task_time, task_end_time, completed, project_id, project:projects(id, name, hidden)";

// Every tag on todos outside hidden projects, with how many use it.
export async function loadAllTags() {
  const rows = await load("tags", supabase.from("scheduled_tasks")
    .select("tags, project:projects(hidden)").neq("tags", "{}").limit(2000));
  return rows ? tagCounts(rows.filter((r) => visible(r.project))) : null;
}

// "#tag" finds the todos and notes with that tag; other searches also match tag names.
export async function search(q) {
  if (q.startsWith("#")) {
    const tag = normalizeTag(q);
    const rows = tag ? await load("search", supabase.from("scheduled_tasks").select(TODO_SEARCH_FIELDS)
      .contains("tags", [tag]).limit(100)) : [];
    const noteRows = tag ? await load("search", supabase.from("project_notes").select(NOTE_SEARCH_FIELDS)
      .contains("tags", [tag]).limit(100)) : [];
    const tasks = (rows ?? []).filter((t) => visible(t.project));
    const notes = (noteRows ?? []).filter((n) => visible(n.project))
      .map((n) => ({ id: n.id, kind: "project", title: n.title, text: n.details, tags: n.tags, project: n.project }));
    return { projects: [], projectTodos: tasks.filter((t) => t.project_id), tasks: tasks.filter((t) => !t.project_id), reminders: [], routines: [], events: [], notes };
  }
  const tag = normalizeTag(q);
  const [projects, textTasks, tagTasks, reminders, routines, events, projectNoteRows, tagNoteRows, taskNoteRows, eventNoteRows] = await Promise.all([
    searchTable("projects", "id, name, description, starred", ["name", "description"], q, (x) => x.eq("hidden", false)),
    searchTable("scheduled_tasks", TODO_SEARCH_FIELDS, ["title", "note"], q),
    tag ? load("search", supabase.from("scheduled_tasks").select(TODO_SEARCH_FIELDS).contains("tags", [tag]).limit(25)) : [],
    searchTable("todos", "id, title, note, completed", ["title", "note"], q),
    searchTable("daily_routines", "id, title, note", ["title", "note"], q),
    searchTable("events", "id, name, description, event_date, end_date, event_time, event_end_time, repeats, countdown_from, countdown_days", ["name", "description"], q),
    searchTable("project_notes", NOTE_SEARCH_FIELDS, ["title", "details"], q),
    tag ? load("search", supabase.from("project_notes").select(NOTE_SEARCH_FIELDS).contains("tags", [tag]).limit(25)) : [],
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
      ...[...new Map([...projectNoteRows, ...(tagNoteRows ?? [])].map((n) => [n.id, n])).values()]
        .filter((n) => visible(n.project))
        .map((n) => ({ id: n.id, kind: "project", title: n.title, text: n.details, tags: n.tags, project: n.project })),
      ...taskNoteRows.filter((n) => n.task && visible(n.task.project))
        .map((n) => ({ id: n.id, kind: "task", text: n.body, date: n.note_date, task: n.task, project: n.task.project })),
      ...eventNoteRows.filter((n) => n.event)
        .map((n) => ({ id: n.id, kind: "event", text: n.body, date: n.note_date, event: n.event })),
    ],
  };
}
