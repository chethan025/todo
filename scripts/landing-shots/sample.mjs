// Made-up data for the landing page's screenshots, and just enough of
// Supabase's REST API to serve it to the app. Nothing here is a real person
// or a real task, and nothing leaves this machine.

export const NOW = "2027-03-09T10:20:00"; // a Tuesday morning
const TODAY = "2027-03-09";
const USER = "00000000-0000-4000-8000-000000000001";

const day = (n) => {
  const d = new Date(`${TODAY}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const at = (n, time = "09:00") => `${day(n)}T${time}:00+00:00`;
let n = 0;
const id = () => `00000000-0000-4000-8000-${String(++n + 1000).padStart(12, "0")}`;

const project = (name, color, icon, description, starred = false) => ({
  id: id(), name, color, icon, description, starred, hidden: false, created_at: at(-60 + n), user_id: USER,
});
const bread = project("Sourdough timer", "orange", "rocket", "An app that tells you when the dough is ready, not when the recipe says so.", true);
const flat = project("New flat", "teal", "home", "Everything between signing and sleeping there.", true);
const spanish = project("Spanish, properly", "pink", "book", "Enough to order, argue and apologise by June.");
const projects = [bread, flat, spanish];

const task = (title, f = {}) => ({
  id: id(), title, status: null, date: null, end_date: null, due_date: null, task_time: null, task_end_time: null,
  completed: false, completed_at: null, created_at: at(-20, "08:00"), project_id: null, sort_order: null, tags: [],
  note: null, note_preview: null, checklist_done: null, checklist_total: null, user_id: USER, ...f,
});
const inBread = (title, status, f) => task(title, { project_id: bread.id, status, ...f });
const inFlat = (title, f) => task(title, { project_id: flat.id, ...f });
const done = (d, time = "15:00") => ({ completed: true, completed_at: at(d, time) });

const CHECKLIST = `Beta opens on **Friday**. Six bakers have said yes.

- [x] Pick the six testers
- [x] Record a rise in a cold kitchen
- [x] Write the one-page guide
- [ ] Fix the timer that runs on after the phone locks
- [ ] Send the invitations`;

export const checklistTask = inBread("Open the beta to six bakers", "building", {
  date: day(-1), end_date: day(2), due_date: day(3), tags: ["beta", "people"], note: CHECKLIST,
  note_preview: "Beta opens on Friday. Six bakers have said yes.", checklist_done: 3, checklist_total: 5,
});

const tasks = [
  checklistTask,
  inBread("Timer keeps running when the phone locks", "debug", { date: day(0), due_date: day(0), task_time: "11:00:00", task_end_time: "12:30:00", tags: ["bug"] }),
  inBread("Warm-kitchen mode", "testing", { date: day(0), end_date: day(1), due_date: day(1) }),
  inBread("Photos for the first screen", "review", { date: day(2), due_date: day(2), task_time: "10:00:00", task_end_time: "11:30:00" }),
  inBread("Share a loaf", "planning", { tags: ["later"] }),
  inBread("Starter diary", "planning", { due_date: day(9) }),
  inBread("Read flour weight aloud", "building", { due_date: day(6), tags: ["voice"] }),
  inBread("Rye and spelt timings", "testing", { due_date: day(4) }),
  inBread("Two loaves at once", "planning"),
  inBread("An alarm for people who bake at 5 am", "building", { due_date: day(3) }),
  inBread("Ask why the cold kitchen reads warm", "testing", { due_date: day(5) }),
  inBread("Dough thermometer readings", "launched", { ...done(-1, "16:10") }),
  inBread("Quiet alarm", "launched", { ...done(-3, "11:20") }),
  inFlat("Measure the hallway for the bookcase", { date: day(0), due_date: day(0) }),
  inFlat("Hand over the old keys", { date: day(3), due_date: day(3), task_time: "09:00:00", task_end_time: "10:00:00" }),
  inFlat("Book the van", { date: day(1), due_date: day(1) }),
  inFlat("Change the address at the bank", { ...done(-2, "12:00") }),
  inFlat("Defrost the freezer", { ...done(0, "08:40"), date: day(0), due_date: day(0) }),
  task("Reply to Noor about Saturday", { date: day(0), due_date: day(0) }),
  task("Return the library books", { date: day(-1), due_date: day(-1) }),
  task("Dentist", { date: day(1), due_date: day(1), task_time: "15:30:00", task_end_time: "16:15:00" }),
  task("Service the bike", { date: day(4), due_date: day(5) }),
  task("Order the birthday cake", { ...done(-1, "18:00") }),
  task("Renew the passport", { ...done(-4, "10:00") }),
  task("Call the landlord", { ...done(-3, "09:30") }),
  task("Pay the electricity bill", { ...done(-5, "19:00") }),
  task("Spanish: chapter four", { project_id: spanish.id, ...done(-3, "20:00") }),
  task("Spanish: watch one film without subtitles", { project_id: spanish.id, date: day(5), due_date: day(5) }),
];

const routine = (title, start, end, completed, note = null, next = null) => ({
  id: id(), title, "start-time": start, "end-time": end, completed, last_completed_date: completed ? TODAY : null,
  note, next_day_reminder: next, created_at: at(-90 + n), user_id: USER,
});
const daily_routines = [
  routine("Feed the starter", "07:00:00", "07:10:00", true, "50 g flour, 50 g water, 50 g starter."),
  routine("Walk before screens", "07:15:00", "07:45:00", true),
  routine("Deep work", "09:00:00", "10:45:00", false, "Phone in the other room.", "Start with the lock-screen bug."),
  routine("Twenty minutes of Spanish", "13:30:00", "13:50:00", false, null, "Subjunctive again. Sorry."),
  routine("Shut the laptop", "18:00:00", "18:05:00", false),
];

const event = (name, d, f = {}) => ({
  id: id(), name, description: null, event_date: day(d), end_date: null, event_time: null, event_end_time: null,
  countdown_from: at(-20), created_at: at(-20), user_id: USER, ...f,
});
const events = [
  event("Beta opens", 3, { event_time: "09:00:00", event_end_time: "10:00:00", description: "Six bakers, one weekend, a lot of flour.", countdown_from: at(-11) }),
  event("Moving day", 11, { event_time: "08:00:00", event_end_time: "14:00:00", description: "Van at eight. Kettle in the last box.", countdown_from: at(-19) }),
  event("Lisbon with Noor", 38, { end_date: day(42), description: "The first real test of the Spanish. (Yes, it's Portugal.)", countdown_from: at(-30) }),
  event("Lunch with Ilse", 0, { event_time: "12:45:00", event_end_time: "13:30:00", countdown_from: at(-2) }),
  event("Mum's birthday", 62, { countdown_from: at(30) }),
  event("Half marathon", -9, { countdown_from: at(-60) }),
];

const todos = ["Ask Ilse for the plum tart recipe", "Find a good name for the starter", "Look up night trains to Lisbon", "Learn the subjunctive (again)"]
  .map((title, i) => ({ id: id(), title, note: null, completed: false, completed_at: null, created_at: at(-i - 1), user_id: USER }))
  .concat({ id: id(), title: "Buy a proper bread knife", note: null, completed: true, completed_at: at(-1, "11:00"), created_at: at(-9), user_id: USER });

const note = (title, p, tags, d, details, pinned = false) => ({
  id: id(), title, project_id: p?.id ?? null, tags, pinned, sort_order: null, created_at: at(d - 3), updated_at: at(d, "17:30"), details, user_id: USER,
});
const project_notes = [
  note("What the six bakers said", bread, ["beta", "people"], 0, "**Marta:** the alarm is too polite.\n\n**Jon:** wants grams, not cups. Everyone wants grams.", true),
  note("Room by room: what goes where", flat, ["boxes"], -1, "Bookcase in the hallway if it fits."),
  note("Names for the starter", null, ["silly"], -2, "- Clint Yeastwood\n- Bread Pitt\n- Doughlene"),
  note("Why dough slows down in March", bread, ["research"], -4, "Kitchens are 3 °C colder than people think."),
  note("Things I keep forgetting in Spanish", spanish, ["words"], -6, "*Embarazada* does not mean embarrassed."),
];

const daily_routine_history = [];
for (let d = -1; d > -24; d--) {
  daily_routines.forEach((r, i) => daily_routine_history.push({
    id: id(), routine_id: r.id, title: r.title, note: r.note, next_day_reminder: null, start_time: r["start-time"], end_time: r["end-time"],
    completed: (d * -7 + i * 3) % 6 !== 0, log_date: day(d), created_at: at(d, "23:00"), user_id: USER,
  }));
}

const TABLES = {
  projects, scheduled_tasks: tasks, daily_routines, events, todos, project_notes, daily_routine_history, task_notes: [], event_notes: [],
  profiles: [{ id: USER, email: "sam@example.com", display_name: "Sam", quotes: ["Slow is smooth, smooth is fast."], bio: null, look: null, accents: {} }],
};

/* ---------- The bits of PostgREST the app uses ---------- */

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
function matches(row, clause) {
  const group = clause.match(/^(and|or)\((.*)\)$/);
  if (group) return split(group[2])[group[1] === "and" ? "every" : "some"]((c) => matches(row, c));
  const [col, op, ...rest] = clause.split(".");
  return test(row, col, op, rest.join("."));
}

export function answer(url) {
  const table = url.pathname.split("/").pop();
  let rows = [...(TABLES[table] ?? [])];
  for (const [key, value] of url.searchParams) {
    if (["select", "order", "limit", "offset", "columns"].includes(key)) continue;
    rows = rows.filter((r) => (key === "or" ? matches(r, `or${value}`) : matches(r, `${key}.${value}`)));
  }
  for (const part of (url.searchParams.get("order") ?? "").split(",").filter(Boolean).reverse()) {
    const [col, dir] = part.split(".");
    const sign = dir === "desc" ? -1 : 1;
    rows.sort((a, b) => sign * String(a[col] ?? "~").localeCompare(String(b[col] ?? "~")));
  }
  rows = rows.slice(0, Number(url.searchParams.get("limit") ?? 1000));
  return rows.map((r) => ({
    ...r,
    ...(table === "projects" ? { tasks: tasks.filter((t) => t.project_id === r.id) } : {}),
    ...("project_id" in r ? { project: projects.find((p) => p.id === r.project_id) ?? null } : {}),
    ...(table === "events" || table === "scheduled_tasks" ? { notes: [{ count: 0 }] } : {}),
  }));
}

const part = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const user = { id: USER, aud: "authenticated", role: "authenticated", email: "sam@example.com", app_metadata: {}, user_metadata: {}, created_at: at(-90) };
const exp = 4102444800;
export const session = {
  access_token: `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: USER, role: "authenticated", exp })}.sample`,
  token_type: "bearer", refresh_token: "sample", expires_in: 3600, expires_at: exp, user,
};
export const breadId = bread.id;
