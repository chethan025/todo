import { useSyncExternalStore } from "react";

// The look's current colours as hexes, for the kit, which draws on a canvas
// and can't read a CSS variable: fill (--primary, in your accent) and pane
// (the picture's, for the tint of dark glass).
let colors = null;
const listeners = new Set();
const read = () => {
  if (colors) return colors;
  const style = getComputedStyle(document.documentElement);
  const value = (name, or) => style.getPropertyValue(name).trim() || or;
  return (colors = { fill: value("--primary", "#0066d6"), pane: value("--wall-hill-2", "#1e223c") });
};
const changed = () => {
  colors = null;
  listeners.forEach((fn) => fn());
};
window.addEventListener("app:theme", changed);
window.addEventListener("app:accent", changed);
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export default function useGlassColors() {
  return useSyncExternalStore(subscribe, read);
}
