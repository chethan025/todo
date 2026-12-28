// What the app has loaded: one live copy per key, shared by everything that
// shows it. Two parts of a page (or the page and the sidebar) that ask for
// the same key get the same data, share one request, and see each other's
// changes at once. Components read it with hooks/useLoader.js; lib/changes.js
// updates it when something is ticked, added or edited.
//
// Keys name what is loaded (e.g. "scheduled:2026-12-17"), so two loaders
// never share a copy by accident. The last data of every key stays here (and
// on this device, see deviceCache.js), to show at once next time while a
// fresh copy loads.
import { erase, keep, openFor } from "./deviceCache.js";

// key -> { view, watchers, load, run, startedAt }
// - view: what components see (a new object whenever something changes)
//   { data, ready: there is data, failed: the first load didn't work,
//     old: from an earlier visit, not refreshed yet }
// - startedAt: when the load on its way started (null: there is none)
const entries = new Map();
const NOTHING = { data: null, ready: false, failed: false, old: false };

// Changes made here that a load on its way may not know about: { which,
// update, savedAt }. savedAt is null until the database has it.
let changes = [];
let clock = 0;

function entry(key) {
  if (!entries.has(key)) entries.set(key, { view: NOTHING, watchers: new Set(), load: null, run: 0, startedAt: null });
  return entries.get(key);
}

const matches = (which, key) => (typeof which === "string" ? key === which : which.test(key));

function show(e, view) {
  e.view = view;
  e.watchers.forEach((fn) => fn());
}

async function run(key, e) {
  const mine = ++e.run;
  const startedAt = e.startedAt = ++clock;
  if (e.view.failed) show(e, NOTHING); // trying again
  const loaded = await e.load().catch((error) => { console.error(`Loading ${key} failed:`, error); return null; });
  if (mine !== e.run) return; // a newer load is on its way
  e.startedAt = null;
  if (loaded != null) {
    const data = changes
      .filter((c) => matches(c.which, key) && (c.savedAt === null || c.savedAt > startedAt))
      .reduce((d, c) => c.update(d), loaded);
    keep(key, data);
    show(e, { data, ready: true, failed: false, old: false });
  } else if (!e.view.ready) show(e, { ...NOTHING, failed: true }); // else keep what was there
  tidy();
}

// Forgets the changes every load on its way has started after.
function tidy() {
  const oldest = Math.min(...[...entries.values()].map((e) => e.startedAt ?? Infinity));
  changes = changes.filter((c) => c.savedAt === null || c.savedAt > oldest);
}

export const view = (key) => entries.get(key)?.view ?? NOTHING;

export function subscribe(key, fn) {
  const e = entry(key);
  e.watchers.add(fn);
  return () => e.watchers.delete(fn);
}

// A component starts showing `key`: loads it, unless that's happening already.
export function open(key, load) {
  const e = entry(key);
  e.load = load;
  if (e.startedAt === null) run(key, e);
}

// Loads again what is on screen now of the given keys (each a key or a
// pattern). The rest does so when it's next shown.
export function reload(...which) {
  for (const [key, e] of entries) {
    if (e.load && e.watchers.size && which.some((w) => matches(w, key))) run(key, e);
  }
}

// Changes the data of the given keys (a key or a pattern) here, at once.
// `update(data)` must be safe to run twice: it's repeated on what a load on
// its way brings, if that may be from before the change.
// saving: it still has to be saved. Call the returned function when it is
// (saved()), or when that failed (saved(false)).
export function patch(which, update, { saving = false } = {}) {
  const change = { which, update, savedAt: saving ? null : ++clock };
  changes.push(change);
  for (const [key, e] of entries) {
    if (!e.view.ready || !matches(which, key)) continue;
    const data = update(e.view.data);
    if (data == null || data === e.view.data) continue;
    keep(key, data);
    show(e, { ...e.view, data });
  }
  if (!saving) tidy();
  return (ok = true) => {
    if (ok) change.savedAt = ++clock;
    else changes = changes.filter((c) => c !== change);
    tidy();
  };
}

// Everything on screen, after an undo or redo.
export const reloadAll = () => reload(/^/);
if (typeof window !== "undefined") window.addEventListener("app:data-changed", reloadAll);

function forget() {
  changes = [];
  for (const [key, e] of entries) {
    e.run++; // a load still on its way is someone else's by now
    Object.assign(e, { view: NOTHING, startedAt: null });
    if (!e.watchers.size) entries.delete(key);
  }
}

// Forget everything, on this device too (on sign-out).
export function clearLoaderCache() {
  forget();
  return erase();
}

// Once an account is signed in: what it loaded on an earlier visit.
export async function openLoaderCache(userId) {
  forget();
  for (const [key, data] of await openFor(userId)) {
    const e = entry(key);
    if (!e.view.ready) show(e, { data, ready: true, failed: false, old: true });
  }
  reloadAll();
}
