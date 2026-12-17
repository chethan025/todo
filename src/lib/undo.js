// App-wide undo and redo of saved changes (ticks, edits, adds, deletes…).
//
// lib/api.js records each change it saves as an entry
// { label, undo(), redo() }, where undo/redo are async and return true on
// success. Undo / redo run one at a time; after one, every useLoader
// reloads ("app:data-changed") so all pages show the restored data.
//
// Ctrl/⌘+Z and Ctrl/⌘+Shift+Z (or Ctrl+Y) outside text fields, and the
// header buttons, call undo() / redo(). Inside a text field those keys
// undo typing, as usual.

const LIMIT = 50;
const undoStack = [];
const redoStack = [];
const listeners = new Set();
let busy = false;

let snap = null;
const notify = () => {
  snap = null;
  listeners.forEach((fn) => fn());
};
const toast = (detail) => window.dispatchEvent(new CustomEvent("app:toast", { detail }));
export const dataChanged = () => window.dispatchEvent(new Event("app:data-changed"));

// { canUndo, canRedo, undoLabel, redoLabel, busy } for buttons. The same
// object until something changes (for useSyncExternalStore).
export function undoState() {
  return snap ??= {
    canUndo: undoStack.length > 0 && !busy,
    canRedo: redoStack.length > 0 && !busy,
    undoLabel: undoStack.at(-1)?.label ?? null,
    redoLabel: redoStack.at(-1)?.label ?? null,
    busy,
  };
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Adds a change that was just saved. A new change clears the redo list.
// withToast: show a toast with an Undo button (used for deletes).
export function record(entry, { withToast = false } = {}) {
  if (busy) return; // changes made by undo/redo themselves aren't recorded
  undoStack.push(entry);
  if (undoStack.length > LIMIT) undoStack.shift();
  redoStack.length = 0;
  notify();
  if (withToast) {
    toast({ text: entry.label, kind: "info", action: { label: "Undo", run: () => undo(entry) } });
  }
}

async function step(from, to, method, verb, only) {
  if (busy || from.length === 0) return false;
  // From a toast: only if that change is still the latest one.
  if (only && from.at(-1) !== only) {
    toast({ text: `Undo the newer changes first (${undoState().undoLabel}).`, kind: "info" });
    return false;
  }
  const entry = from.pop();
  busy = true;
  notify();
  let ok = false;
  try {
    ok = await entry[method]();
  } catch (error) {
    console.error(`${verb} failed:`, error);
  }
  busy = false;
  if (ok) to.push(entry);
  // On failure the entry is dropped: what's saved may be half changed.
  notify();
  dataChanged();
  toast(ok ? { text: `${verb}: ${entry.label}`, kind: "info" } : { text: `Couldn't ${verb.toLowerCase()} "${entry.label}".` });
  return ok;
}

// Forget everything (e.g. on sign-out).
export function clearUndo() {
  undoStack.length = 0;
  redoStack.length = 0;
  notify();
}

export const undo = (only) => step(undoStack, redoStack, "undo", "Undone", only);
export const redo = () => step(redoStack, undoStack, "redo", "Redone");
