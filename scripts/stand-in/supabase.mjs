// A stand-in for Supabase: just enough of its REST API (PostgREST) to run the
// app without a database, on made-up tables. It saves too: what the app adds,
// changes and deletes is there the next time it asks, along with the few
// things the real database does by itself (ids, completed_at, deleting what
// belongs to a deleted row).
//
//   const db = createStandIn(tables, { now: () => new Date() });
//   db.answer({ method, url, headers, body }) -> { status, headers, json }
//
// Used by the landing page's pictures (scripts/landing-shots) and the browser
// tests (tests/app).
import { randomUUID } from "node:crypto";

// Rows that go with a row (on delete cascade): [table, column].
const CASCADE = {
  projects: [["scheduled_tasks", "project_id"], ["project_notes", "project_id"]],
  scheduled_tasks: [["task_notes", "task_id"]],
  events: [["event_notes", "event_id"]],
};
// What the database fills in on a new row.
const DEFAULTS = {
  scheduled_tasks: { status: null, date: null, end_date: null, due_date: null, task_time: null, task_end_time: null, completed: false, completed_at: null, project_id: null, sort_order: null, tags: [], note: null },
  todos: { note: null, completed: false, completed_at: null },
  daily_routines: { completed: false, last_completed_date: null, note: null, next_day_reminder: null },
  projects: { description: null, color: null, icon: null, starred: false, hidden: false },
  task_notes: { pinned: false, sort_order: null },
  event_notes: { pinned: false, sort_order: null },
  project_notes: { pinned: false, sort_order: null, details: null, tags: [], project_id: null },
};
const TICKED = ["scheduled_tasks", "todos"]; // completed_at follows completed

/* ---------- Filters ---------- */

// "a,and(b,c)" -> ["a", "and(b,c)"]
function split(s) {
  const out = [];
  let depth = 0, from = 0;
  [...s].forEach((c, i) => {
    if (c === "(" || c === "{") depth++;
    if (c === ")" || c === "}") depth--;
    if (c === "," && !depth) { out.push(s.slice(from, i)); from = i + 1; }
  });
  return [...out, s.slice(from)];
}
const list = (s) => s.slice(1, -1).split(",").filter(Boolean).map((x) => x.replace(/^"|"$/g, ""));
function test(row, col, op, raw) {
  if (op === "not") { const [o, ...rest] = raw.split("."); return !test(row, col, o, rest.join(".")); }
  const v = row[col];
  if (op === "is") return raw === "null" ? v == null : v === (raw === "true");
  if (op === "neq" && Array.isArray(v)) return v.length > 0;
  if (op === "cs") return list(raw).every((x) => v?.includes(x));
  if (op === "in") return list(raw).includes(String(v));
  if (v == null) return false;
  if (op === "ilike") return String(v).toLowerCase().includes(raw.replace(/^[%*]|[%*]$/g, "").toLowerCase());
  const time = (x) => (/T/.test(x) ? new Date(x).toISOString() : String(x));
  const [a, b] = [time(v), time(raw)];
  return { eq: a === b, neq: a !== b, gt: a > b, gte: a >= b, lt: a < b, lte: a <= b }[op];
}

// Does a row match a filter, e.g. "due_date.lt.2027-03-09" or "or(a,and(b,c))"?
export function matches(row, clause) {
  const group = clause.match(/^(and|or)\((.*)\)$/);
  if (group) return split(group[2])[group[1] === "and" ? "every" : "some"]((c) => matches(row, c));
  const [col, op, ...rest] = clause.split(".");
  return test(row, col, op, rest.join("."));
}

const NOT_FILTERS = ["select", "order", "limit", "offset", "columns", "on_conflict"];

function compare(a, b) {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b));
}
// "date.asc.nullslast" -> a sort function. Like Postgres, nulls count as the
// largest value unless it says otherwise.
function by(part) {
  const [col, ...flags] = part.split(".");
  const desc = flags.includes("desc");
  const nullsFirst = flags.includes("nullsfirst") || (desc && !flags.includes("nullslast"));
  return (x, y) => {
    const a = x[col] ?? null;
    const b = y[col] ?? null;
    if (a === null || b === null) return a === b ? 0 : (a === null) === nullsFirst ? -1 : 1;
    return desc ? compare(b, a) : compare(a, b);
  };
}

/* ---------- The tables ---------- */

export function createStandIn(tables, { now = () => new Date() } = {}) {
  const db = structuredClone(tables);
  const rowsOf = (table) => (db[table] ??= []);
  const find = (table, id) => rowsOf(table).find((r) => r.id === id) ?? null;

  const withDatabaseFields = (table, row, before) => {
    const r = { ...row };
    if (TICKED.includes(table) && r.completed !== Boolean(before?.completed)) {
      r.completed_at = r.completed ? (before ? null : r.completed_at) ?? now().toISOString() : null;
    }
    if (table === "scheduled_tasks") r.note_preview = r.note?.slice(0, 280) ?? null;
    return r;
  };

  function remove(table, gone) {
    const ids = gone.map((r) => r.id);
    db[table] = rowsOf(table).filter((r) => !ids.includes(r.id));
    for (const [child, key] of CASCADE[table] ?? []) {
      const rows = rowsOf(child).filter((r) => ids.includes(r[key]));
      if (rows.length) remove(child, rows);
    }
  }

  // A row with everything the app ever embeds in it.
  const count = (table, key, id) => [{ count: rowsOf(table).filter((r) => r[key] === id).length }];
  const embed = (table, r) => ({
    ...r,
    ...(table === "projects" ? { tasks: rowsOf("scheduled_tasks").filter((t) => t.project_id === r.id) } : {}),
    ...("project_id" in r ? { project: find("projects", r.project_id) } : {}),
    ...(table === "scheduled_tasks" ? { notes: count("task_notes", "task_id", r.id) } : {}),
    ...(table === "events" ? { notes: count("event_notes", "event_id", r.id), type: find("event_types", r.type_id) } : {}),
    ...(table === "task_notes" ? { task: embed("scheduled_tasks", find("scheduled_tasks", r.task_id)) } : {}),
    ...(table === "event_notes" ? { event: find("events", r.event_id) } : {}),
  });

  function answer({ method = "GET", url, headers = {}, body = null }) {
    const table = url.pathname.split("/").pop();
    const prefer = headers.prefer ?? "";
    let rows = [...rowsOf(table)];
    for (const [key, value] of url.searchParams) {
      if (NOT_FILTERS.includes(key)) continue;
      rows = rows.filter((r) => (key === "or" ? matches(r, `or${value}`) : matches(r, `${key}.${value}`)));
    }
    let status = 200;
    if (method === "POST") {
      status = 201;
      rows = [body].flat().map((r) => withDatabaseFields(table, {
        id: randomUUID(), created_at: now().toISOString(), updated_at: now().toISOString(), ...DEFAULTS[table], ...r,
      }));
      rowsOf(table).push(...rows);
    } else if (method === "PATCH") {
      rows = rows.map((r) => {
        const next = withDatabaseFields(table, { ...r, ...body }, r);
        rowsOf(table).splice(rowsOf(table).indexOf(r), 1, next);
        return next;
      });
    } else if (method === "DELETE") {
      remove(table, rows);
    } else {
      const order = (url.searchParams.get("order") ?? "").split(",").filter(Boolean).map(by);
      rows.sort((a, b) => { for (const o of order) { const n = o(a, b); if (n) return n; } return 0; });
    }
    const total = rows.length;
    rows = rows.slice(0, Number(url.searchParams.get("limit") ?? 1000));
    const range = { "content-range": `${rows.length ? `0-${rows.length - 1}` : "*"}/${total}` };
    if (method !== "GET" && !prefer.includes("return=representation")) return { status: method === "POST" ? 201 : 204, headers: range, json: null };
    const out = rows.map((r) => embed(table, r));
    return { status, headers: range, json: headers.accept?.includes("pgrst.object") ? out[0] ?? null : out };
  }

  return { answer, rows: rowsOf };
}

/* ---------- In a browser (Playwright) ---------- */

export const STAND_IN_URL = "https://sample.supabase.co";
export const STAND_IN_ENV = { VITE_SUPABASE_URL: STAND_IN_URL, VITE_SUPABASE_ANON_KEY: "sample" };

// Sends everything a browser context asks of Supabase to a stand-in, signed
// in as `session`. `fails(request)` can make a request fail.
export async function connectStandIn(context, db, session, { fails = () => false } = {}) {
  await context.addInitScript((s) => { localStorage.setItem("sb-sample-auth-token", JSON.stringify(s)); }, session);
  await context.route(`${STAND_IN_URL}/**`, (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (!url.pathname.startsWith("/rest/")) return route.fulfill({ status: 200, headers: cors, json: session.user });
    const asked = { method: req.method(), url, headers: req.headers(), body: req.postDataJSON() };
    if (fails(asked)) return route.fulfill({ status: 400, headers: cors, json: { message: "made to fail", code: "TEST" } });
    const { status, headers, json } = db.answer(asked);
    const empty = status === 204 || req.method() === "HEAD" || json === null && req.method() !== "GET";
    return route.fulfill({ status, headers: { ...cors, ...headers }, ...(empty ? {} : { json }) });
  });
}
