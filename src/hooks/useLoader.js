import { useCallback, useEffect, useState } from "react";

// Runs `load` (an async function returning data, or null on failure)
// whenever `key` changes or reload() is called.
// - data: the last successfully loaded value (null until the first load)
// - loading: true until the first load for the current key finishes
// - setData: update the data locally, e.g. for an instant tick
// Every loader also reloads after an undo or redo ("app:data-changed").
export default function useLoader(load, key) {
  const [state, setState] = useState({ data: null, key: undefined });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load().then((data) => {
      if (cancelled) return;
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
    (update) => setState((s) => ({ ...s, data: update(s.data) })),
    []
  );

  return { data: state.data, loading: state.key !== key, reload, setData };
}
