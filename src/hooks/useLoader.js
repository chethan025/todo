import { useCallback, useEffect, useState } from "react";
import { erase, keep, openFor } from "../lib/deviceCache";

// The last data each key loaded. Coming back to a page, or opening the app
// again (lib/deviceCache.js), shows it at once (no skeleton) while a fresh
// copy loads in the background. Keys must name what is loaded (e.g. "scheduled:2026-12-17"),
// so two loaders never share an entry by accident.
const cache = new Map();
// Keys whose data is from an earlier visit and hasn't been refreshed yet.
const old = new Set();

function store(key, data) {
  cache.set(key, data);
  keep(key, data);
}

// Forget everything, on this device too (on sign-out).
export function clearLoaderCache() {
  cache.clear();
  old.clear();
  return erase();
}

// Once an account is signed in: what it loaded on an earlier visit.
export async function openLoaderCache(userId) {
  cache.clear();
  old.clear();
  for (const [key, data] of await openFor(userId)) {
    cache.set(key, data);
    old.add(key);
  }
}

// Runs `load` (an async function returning data, or null on failure)
// whenever `key` changes or reload() is called.
// - data: the last successfully loaded value (null until the first load),
//   or the cached value for this key from an earlier visit
// - loading: true until there is something to show for the current key
// - old: the data is from an earlier visit; wait with a form to edit it
// - setData: update the data locally, e.g. for an instant tick
// Every loader also reloads after an undo or redo ("app:data-changed").
export default function useLoader(load, key) {
  const [state, setState] = useState(() => ({ data: cache.get(key) ?? null, key: cache.has(key) ? key : undefined }));
  const [version, setVersion] = useState(0);

  // A new key: show its cached data (if any) straight away.
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    setState(cache.has(key) ? { data: cache.get(key), key } : (s) => ({ data: s.data, key: undefined }));
  }

  useEffect(() => {
    let cancelled = false;
    load().then((data) => {
      if (cancelled) return;
      if (data != null) {
        old.delete(key);
        store(key, data);
      }
      // On failure keep what was there before.
      setState((s) => ({ data: data ?? s.data, key }));
    });
    return () => { cancelled = true; };
    // `load` is recreated every render; `key` says when its result changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    window.addEventListener("app:data-changed", reload);
    return () => window.removeEventListener("app:data-changed", reload);
  }, [reload]);
  const setData = useCallback(
    (update) => setState((s) => {
      const data = update(s.data);
      if (s.key !== undefined && data != null) store(s.key, data);
      return { ...s, data };
    }),
    []
  );

  return { data: state.data, loading: state.key !== key, old: old.has(key), reload, setData };
}
