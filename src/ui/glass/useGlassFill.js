import { useSyncExternalStore } from "react";

// The look's fill colour (--primary, in your accent) as a hex. The kit's
// ticks and sliders are drawn on a canvas, which can't read a CSS variable.
let fill = null;
const listeners = new Set();
const read = () => (fill ??= getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() || "#0066d6");
const changed = () => {
  fill = null;
  listeners.forEach((fn) => fn());
};
window.addEventListener("app:theme", changed);
window.addEventListener("app:accent", changed);
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export default function useGlassFill() {
  return useSyncExternalStore(subscribe, read);
}
