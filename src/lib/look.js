// Which look (theme) is on, and putting it on the page. What each look is,
// is in looks.js: a whole stylesheet (styles/<theme>.css) and how a few pages
// lay themselves out. Light or dark is chosen separately (lib/theme.js) and
// works in every look.
//
// The pick is saved on your profile (profiles.look), so it follows you to
// every device, and is also remembered in this browser (localStorage) so
// the right look draws at once, before the profile has loaded. Only the
// chosen look's stylesheet is loaded; main.jsx waits for it before
// drawing the app, so nothing shows unstyled.
import { useEffect, useSyncExternalStore } from "react";
import { paintLook, skyColors, tintColor } from "./accent";
import { DEFAULT, accentOf, firstLook, lookOf, themeOf, valid } from "./looks";

const KEY = "look";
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

// Glass only: its components (ui/glass/kit.js) and their utility classes,
// loaded with the look and taken off the page with it. If they can't load,
// the app's plain controls are used.
let kit = null;
async function loadKit(wanted) {
  if (!wanted) {
    document.getElementById("kit-css")?.remove();
    return;
  }
  try {
    const [{ default: css }, parts] = await Promise.all([import("../styles/glass-kit.css?inline"), import("../ui/glass/kit")]);
    if (!document.getElementById("kit-css")) {
      const el = document.createElement("style");
      el.id = "kit-css";
      el.textContent = css;
      document.head.appendChild(el);
    }
    kit = parts;
  } catch { /* offline, or an old deploy: no kit */ }
}

// Puts the look's stylesheet on the page (replacing the other look's).
async function applySheet(value) {
  const { default: css } = await lookOf(value).sheet();
  await loadKit(value === "glass");
  document.documentElement.dataset.look = value;
  // Re-tinted to your colour for this look, if you picked one (lib/accent.js).
  paintLook(accentOf(value), css);
  paintBar(value);
}

// The browser bar's colour (on phones, the strip behind the clock), in your
// colour too. In Glass it is the top of the sky, so it runs into the picture;
// in Cozy the page keeps its cold colour whatever the accent.
// Also remembers it and the page's colour, for index.html to use from the
// first moment of the next visit.
export function paintBar(value = look) {
  const sky = value === "glass" ? skyColors() : null;
  const { bar: ownBar, page, coldBar } = lookOf(value);
  const pair = (colors) => sky ?? (coldBar ? colors : colors.map((c) => tintColor(c, accentOf(value))));
  const bar = pair(ownBar);
  try { localStorage.setItem("boot", JSON.stringify({ look: value, bar, page: pair(page) })); } catch { /* private mode */ }
  const color = bar[document.documentElement.dataset.theme === "light" ? 1 : 0];
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta || meta.content === color) return;
  // A new element: iPhones can miss a change to the old one.
  const next = meta.cloneNode();
  next.content = color;
  meta.replaceWith(next);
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

// Fetches a look's stylesheet (and Glass's parts) without putting it on, so
// picking it shows at once. For the landing page's theme row.
export function warmLook(value) {
  const parts = [lookOf(firstLook(themeOf(value))).sheet()];
  if (value === "glass") parts.push(import("../styles/glass-kit.css?inline"), import("../ui/glass/kit"));
  return Promise.allSettled(parts);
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

// The kit re-reads the page's colours when <html>'s style attribute changes,
// but doesn't see a changed <style> (a new accent, the sliders, the
// picture). This tells it.
let paints = 0;
export const repaintKit = () => { if (kit) document.documentElement.style.setProperty("--kit-paint", ++paints); };
if (typeof window !== "undefined") window.addEventListener("app:accent", repaintKit);

// Everything about the current look (its record in looks.js).
export const useLookOf = () => lookOf(useLook());

// The Glass look's components, or null in every other look.
export const useGlassKit = () => (useLook() === "glass" ? kit : null);
