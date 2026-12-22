// What the pages last loaded, kept on this device (IndexedDB), so opening the
// app shows it at once while a fresh copy loads (see hooks/useLoader.js).
// - Only the signed-in account's: signing out, or in as someone else, erases it.
// - Not the notes you write: an old copy in an edit form could overwrite a
//   newer one saved on another device.
// - Data saved by another version of the app is dropped, as its shape may
//   differ, and so is anything not refreshed for two weeks.
// Without IndexedDB (some private windows) nothing is kept, and that's fine.
const NOT_KEPT = /^(note|notes|note-details|task_notes|event_notes):/;
const KEEP_FOR = 14 * 86400000;
// This file's address in a build has a hash of the code in it.
const VERSION = import.meta.url;
const SLOW = 500; // ms: don't hold up the app any longer than this

let owner = null; // whose data may be read and written now
let waiting = new Map(); // key -> data to write
let timer = 0;

let opened;
function database() {
  opened ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("todo-cache", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("loads", { keyPath: "key" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opened;
}

// Runs `work(store)` in one transaction; done when it's on disk.
async function change(work) {
  try {
    const db = await database();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("loads", "readwrite");
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error);
      work(tx.objectStore("loads"));
    });
  } catch { /* no storage, or it's full: go without */ }
}

function write() {
  clearTimeout(timer);
  timer = 0;
  if (!owner || !waiting.size) return;
  const user = owner;
  const entries = waiting;
  waiting = new Map();
  change((store) => {
    // Signed out in the meantime: write nothing.
    if (owner !== user) return;
    for (const [key, data] of entries) store.put({ key, data, user, version: VERSION, at: Date.now() });
  });
}
document.addEventListener("visibilitychange", () => { if (document.hidden) write(); });

export function keep(key, data) {
  if (!owner || NOT_KEPT.test(key)) return;
  waiting.set(key, data);
  timer ||= setTimeout(write, 300);
}

// Starts keeping `user`'s data. -> [[key, data]] kept from before, after
// erasing whatever isn't theirs or is out of date.
export function openFor(user) {
  owner = user;
  waiting = new Map();
  const found = [];
  const read = change((store) => {
    store.openCursor().onsuccess = (e) => {
      const at = e.target.result;
      if (!at) return;
      const { key, data, ...from } = at.value;
      if (from.user === user && from.version === VERSION && Date.now() - from.at < KEEP_FOR) found.push([key, data]);
      else at.delete();
      at.continue();
    };
  }).then(() => found);
  return Promise.race([read, new Promise((resolve) => setTimeout(() => resolve([]), SLOW))]);
}

// Signed out: erases everything.
export function erase() {
  owner = null;
  waiting = new Map();
  return change((store) => store.clear());
}
