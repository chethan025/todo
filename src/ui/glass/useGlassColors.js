import { useSyncExternalStore } from "react";

// The look's current colours as hexes, for the kit, which draws on a canvas
// and can't read a CSS variable: fill (--primary, in your accent), pane (the
// picture's, for the tint of dark glass) and wall (the picture's own).
let colors = null;
const listeners = new Set();
const read = () => {
  if (colors) return colors;
  const style = getComputedStyle(document.documentElement);
  const value = (name, or) => style.getPropertyValue(name).trim() || or;
  const wall = (part) => value(`--wall-${part}`, "#1e223c");
  return (colors = {
    fill: value("--primary", "#0066d6"),
    pane: wall("hill-2"),
    wall: { top: wall("top"), sky: wall("sky"), low: wall("low"), glow: wall("glow"), hills: [wall("hill-1"), wall("hill-2"), wall("hill-3")] },
  });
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
