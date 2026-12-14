import { useEffect, useState } from "react";

// The current time, updated every `ms` milliseconds (for live countdowns).
// Pass active = false to stop ticking.
export default function useNow(ms = 1000, active = true) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return now;
}
