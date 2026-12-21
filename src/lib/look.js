// The app's look (its theme): "planner", "glass", "focus", "stone" or "classic". Each look is a whole
// stylesheet (styles/planner.css, focus.css, stone.css, classic.css), and a few pages lay
// themselves out differently per look (useLook). Light or dark is chosen
// separately (lib/theme.js) and works in either look.
//
// The pick is saved on your profile (profiles.look), so it follows you to
// every device, and is also remembered in this browser (localStorage) so
// the right look draws at once, before the profile has loaded. Only the
// chosen look's stylesheet is loaded; main.jsx waits for it before
// drawing the app, so nothing shows unstyled.
import { useEffect, useSyncExternalStore } from "react";
import { paintLook, tintColor } from "./accent";

export const LOOKS = [
  { value: "planner", label: "Planner", text: "Paper pages in a green cover, with a sidebar and a day page for Today." },
  { value: "glass", label: "Glass", text: "Frosted glass over a dusk sky: a see-through sidebar, one toolbar, widgets on Today." },
  { value: "focus", label: "Focus", text: "Calm graphite with one blue accent. The next task in the spotlight, pages in a dock." },
  { value: "stone", label: "Stone", text: "Pale stone and white pages, amber for today and progress. Small type, lots of air." },
  { value: "classic", label: "Classic", text: "The original look: indigo, rounded cards and tabs across the top." },
];
const KEY = "look";
const DEFAULT = "planner";

// The header / browser bar colour of each look, per light and dark.
export const BAR_COLORS = {
  planner: { light: "#1b4d3e", dark: "#133b30" },
  classic: { light: "#ffffff", dark: "#0f1014" },
  stone: { light: "#eeede9", dark: "#1b1a17" },
  focus: { light: "#f7f7f8", dark: "#121314" },
  glass: { light: "#e9ebf0", dark: "#121318" },
};

export const valid = (v) => LOOKS.some((l) => l.value === v);

function savedLook() {
  try {
    const v = localStorage.getItem(KEY);
    return valid(v) ? v : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

let look = typeof window === "undefined" ? DEFAULT : savedLook();
const listeners = new Set();

export const currentLook = () => look;

const SHEETS = {
  planner: () => import("../styles/planner.css?inline"),
  classic: () => import("../styles/classic.css?inline"),
  stone: () => import("../styles/stone.css?inline"),
  focus: () => import("../styles/focus.css?inline"),
  glass: () => import("../styles/glass.css?inline"),
};

// Puts the look's stylesheet on the page (replacing the other look's).
async function applySheet(value) {
  const { default: css } = await SHEETS[value]();
  document.documentElement.dataset.look = value;
  // Re-tinted to your colour for this look, if you picked one (lib/accent.js).
  paintLook(value, css);
  paintBar(value);
}

// The browser bar's colour, in your colour too.
export function paintBar(value = look) {
  const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tintColor(BAR_COLORS[value][theme], value));
}
if (typeof window !== "undefined") window.addEventListener("app:accent", () => paintBar());

// Called once by main.jsx before the first draw.
export const loadLook = () => applySheet(look);

export async function setLook(value) {
  if (!valid(value) || value === look) return;
  try { localStorage.setItem(KEY, value); } catch { /* private mode */ }
  await applySheet(value);
  look = value;
  listeners.forEach((fn) => fn());
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// After sign-in: use the look saved on the profile, if there is one
// (AppShell calls this whenever the profile loads).
export function useProfileLook(saved) {
  useEffect(() => {
    if (valid(saved)) setLook(saved);
  }, [saved]);
}

// The current look, re-rendering when it changes.
export default function useLook() {
  return useSyncExternalStore(subscribe, currentLook, () => DEFAULT);
}

// Glass only: the glass effect settings. Each is kept in this browser under
// its own key and shown as an attribute on <html> when it isn't the default;
// index.html applies them before the first draw.
//   glass        "clear" (default) or "tinted": more opaque, easier to read
//   glass-blur   "soft", "medium" (default) or "strong": how frosted it is
//   glass-wall   "dusk" (default) or "plain": the picture behind the glass
export const GLASS_SETTINGS = {
  glass: { attr: "glass", values: ["clear", "tinted"] },
  "glass-blur": { attr: "glassBlur", values: ["medium", "soft", "strong"] },
  "glass-wall": { attr: "glassWall", values: ["dusk", "plain"] },
};
const readGlass = () => Object.fromEntries(Object.entries(GLASS_SETTINGS).map(([key, { values }]) => {
  let v = null;
  try { v = typeof window === "undefined" ? null : localStorage.getItem(key); } catch { /* private mode */ }
  return [key, values.includes(v) ? v : values[0]];
}));
let glass = readGlass();
const DEFAULT_GLASS = Object.fromEntries(Object.entries(GLASS_SETTINGS).map(([k, { values }]) => [k, values[0]]));
const glassListeners = new Set();
export function setGlass(key, value) {
  const setting = GLASS_SETTINGS[key];
  if (!setting || !setting.values.includes(value)) return;
  glass = { ...glass, [key]: value };
  try { localStorage.setItem(key, value); } catch { /* private mode */ }
  const ds = document.documentElement.dataset;
  if (value === setting.values[0]) delete ds[setting.attr]; else ds[setting.attr] = value;
  glassListeners.forEach((fn) => fn());
}
export const useGlass = () => useSyncExternalStore(
  (fn) => { glassListeners.add(fn); return () => glassListeners.delete(fn); },
  () => glass, () => DEFAULT_GLASS);
