import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { open, patch, reload, subscribe, view } from "../lib/live.js";

// The live data of `key` (lib/live.js), loaded with `load` (an async function
// returning data, or null on failure) when something starts showing it.
// - data: the last successfully loaded value (null until the first load).
//   After a change of key: the previous key's, until there is some
// - loading: true until there is something to show for the current key
// - failed: the first load didn't work, so there's nothing to show; offer
//   reload() (ui/LoadFailed.jsx)
// - old: the data is from an earlier visit; wait with a form to edit it
// - setData: update the data locally, e.g. for a dragged order
export default function useLoader(load, key) {
  const now = useSyncExternalStore(
    useCallback((fn) => subscribe(key, fn), [key]),
    () => view(key)
  );
  useEffect(() => {
    open(key, load);
    // `load` is recreated every render; `key` says when its result changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const [last, setLast] = useState(null);
  if (now.ready && last !== now.data) setLast(now.data);

  return {
    data: now.ready ? now.data : now.failed ? null : last,
    loading: !now.ready && !now.failed,
    failed: now.failed,
    old: now.old,
    reload: useCallback(() => reload(key), [key]),
    setData: useCallback((update) => { patch(key, update); }, [key]),
  };
}
