// The app's look (its theme): "planner", "glass", "focus", "stone",
// "relief", "clay", "classic", one of the Cozy kinds ("cozy-scarf"…) or Brim's
// layouts ("brim", "brim-bento"…). Each
// look is a whole stylesheet (styles/<theme>.css), and a few pages lay
// themselves out differently per look (useLook). Light or dark is chosen
// separately (lib/theme.js) and works in either look.
//
// The pick is saved on your profile (profiles.look), so it follows you to
// every device, and is also remembered in this browser (localStorage) so
// the right look draws at once, before the profile has loaded. Only the
// chosen look's stylesheet is loaded; main.jsx waits for it before
// drawing the app, so nothing shows unstyled.
import { useEffect, useSyncExternalStore } from "react";
import { PICTURES } from "../ui/glass/wall";
import { paintLook, skyColors, tintColor } from "./accent";

// Cozy's kinds: one stylesheet, each with its own navigation, colours and
// scene. Saved as "cozy-<name>".
const COZY = [
  { value: "cozy-scarf", label: "Scarf", text: "Pages on a scarf across the top. Snow outside the window." },
  { value: "cozy-cabin", label: "Cabin", text: "A walnut sidebar and a fire in the fireplace." },
  { value: "cozy-tea", label: "Tea", text: "Pages on a wooden tray at the bottom. Rain outside." },
  { value: "cozy-lantern", label: "Lantern", text: "The open page is a lit lantern. Northern lights outside." },
];

// Brim's layouts: no grid, or a bento grid, which has a few arrangements of
// Today's tiles.
const BRIM = [
  { value: "brim", label: "Lines", text: "No grid. Big type straight on the page, and the whole page drains." },
  { value: "brim-bento", label: "Bento", text: "Today in tiles. The first card of every page drains.", kindsLabel: "Bento style", kinds: [
    { value: "brim-bento", label: "Normal", text: "Your tasks in the big tile, the rest in smaller ones around it." },
    { value: "brim-mosaic", label: "Mosaic", text: "Three columns, with your tasks in the middle." },
    { value: "brim-banner", label: "Banner", text: "The day across the top, everything else in tiles below." },
  ] },
];

export const LOOKS = [
  { value: "planner", label: "Planner", text: "Paper pages in a green cover, with a sidebar and a day page for Today." },
  { value: "glass", label: "Glass", text: "Liquid glass over a picture you choose: controls that bend what is behind them, widgets on Today." },
  { value: "focus", label: "Focus", text: "Calm graphite with one blue accent. The next task in the spotlight, pages in a dock." },
  { value: "stone", label: "Stone", text: "Pale stone and white pages, amber for today and progress. Small type, lots of air." },
  { value: "relief", label: "Relief", text: "One soft moulded surface. A console with a keypad on the right, a dial for your day and pads to press." },
  { value: "clay", label: "Clay", text: "Puffy modelling clay, a colour for every page. Pages on a shelf of blocks, a ball for each thing to do." },
  { value: "brim", label: "Brim", text: "The page fills up with what's left and drains as you tick things off. Big type and open space, with or without a grid.", kinds: BRIM, kindsLabel: "Layout" },
  { value: "cozy", label: "Cozy", text: "Cold outside, warm inside. Soft plain cards, roomy rows and a small scene on Today. Pick the kind you like.", kinds: COZY },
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
  glass: { light: "#c9dcf5", dark: "#0c1433" },
  relief: { light: "#e3e8ed", dark: "#262b31" },
  clay: { light: "#fbe4da", dark: "#2a1f30" },
  brim: { light: "#eff3e4", dark: "#0d1510" },
  "cozy-scarf": { light: "#dce7f1", dark: "#111c2e" },
  "cozy-cabin": { light: "#e2e6ea", dark: "#221a15" },
  "cozy-tea": { light: "#dae9e9", dark: "#092020" },
  "cozy-lantern": { light: "#e6e3f4", dark: "#1e172e" },
};

const has = (l, v) => (l.kinds ? l.kinds.some((k) => has(k, v)) : l.value === v);
export const valid = (v) => LOOKS.some((l) => has(l, v));
// The theme a look belongs to: "cozy" or "brim" for their kinds, itself for the rest.
export const themeOf = (v) => v.split("-")[0];
// The look whose colours it uses: Brim's layouts share one accent, Cozy's
// kinds each have their own.
export const accentOf = (v) => (themeOf(v) === "brim" ? "brim" : v);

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
  relief: () => import("../styles/relief.css?inline"),
  clay: () => import("../styles/clay.css?inline"),
  brim: () => import("../styles/brim.css?inline"),
  cozy: () => import("../styles/cozy.css?inline"),
};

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
  const { default: css } = await SHEETS[themeOf(value)]();
  await loadKit(value === "glass");
  document.documentElement.dataset.look = value;
  // Re-tinted to your colour for this look, if you picked one (lib/accent.js).
  paintLook(accentOf(value), css);
  paintBar(value);
}

// The page colour of each look, per light and dark (as in index.html).
const PAGE_COLORS = {
  planner: { light: "#e7ebe8", dark: "#0d1110" },
  classic: { light: "#ffffff", dark: "#0f1014" },
  stone: { light: "#eeede9", dark: "#1b1a17" },
  focus: { light: "#f7f7f8", dark: "#121314" },
  glass: BAR_COLORS.glass,
  relief: BAR_COLORS.relief,
  clay: BAR_COLORS.clay,
  brim: BAR_COLORS.brim,
  "cozy-scarf": BAR_COLORS["cozy-scarf"],
  "cozy-cabin": BAR_COLORS["cozy-cabin"],
  "cozy-tea": BAR_COLORS["cozy-tea"],
  "cozy-lantern": BAR_COLORS["cozy-lantern"],
};

// The browser bar's colour (on phones, the strip behind the clock), in your
// colour too. In Glass it is the top of the sky, so it runs into the picture;
// in Cozy the page keeps its cold colour whatever the accent.
// Also remembers it and the page's colour, for index.html to use from the
// first moment of the next visit.
export function paintBar(value = look) {
  const sky = value === "glass" ? skyColors() : null;
  const pair = (colors) => sky ?? [colors[accentOf(value)].dark, colors[accentOf(value)].light].map((c) => (value === "glass" || themeOf(value) === "cozy" ? c : tintColor(c, accentOf(value))));
  const bar = pair(BAR_COLORS);
  try { localStorage.setItem("boot", JSON.stringify({ look: value, bar, page: pair(PAGE_COLORS) })); } catch { /* private mode */ }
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
  const parts = [SHEETS[themeOf(value)]()];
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

// The Glass look's components, or null in every other look.
export const useGlassKit = () => (useLook() === "glass" ? kit : null);

// Glass only: the glass effect settings, from the dialog behind Edit
// on the Glass card in Settings. One group for the window glass (sidebar, toolbar, page,
// widgets) and one for cards and sections, each with opacity (0 to 100,
// 50 is the designed amount), blur (px) and brightness (50 to 150%), plus
// the background picture (ui/glass/wall.js) and how soft it is (0 to 100).
// Kept in this browser as JSON ("glass-fx") and as the
// CSS rule they make ("glass-css"), which index.html puts in place before
// the first draw.
export const GLASS_DEFAULTS = {
  win: { opacity: 50, blur: 28, bright: 100 },
  card: { opacity: 50, blur: 0, bright: 100 },
  wall: "hills",
  soft: 0,
};
const FX_KEY = "glass-fx";
const CSS_KEY = "glass-css";
const clamp = (n, lo, hi, d) => (Number.isFinite(+n) ? Math.min(hi, Math.max(lo, Math.round(+n))) : d);
const cleanGroup = (g = {}, d) => ({
  opacity: clamp(g.opacity, 0, 100, d.opacity),
  blur: clamp(g.blur, 0, 64, d.blur),
  bright: clamp(g.bright, 50, 150, d.bright),
});
const clean = (fx = {}) => ({
  win: cleanGroup(fx.win, GLASS_DEFAULTS.win),
  card: cleanGroup(fx.card, GLASS_DEFAULTS.card),
  wall: PICTURES.some((p) => p.value === fx.wall) ? fx.wall : GLASS_DEFAULTS.wall,
  soft: clamp(fx.soft, 0, 100, 0),
});
function readGlass() {
  if (typeof window === "undefined") return GLASS_DEFAULTS;
  try {
    const saved = localStorage.getItem(FX_KEY);
    if (saved) return clean(JSON.parse(saved));
    // The earlier Clear/Tinted, Soft/Medium/Strong and Dusk/Plain choices.
    const blur = { soft: 12, strong: 48 }[localStorage.getItem("glass-blur")];
    return clean({
      win: { opacity: localStorage.getItem("glass") === "tinted" ? 85 : 50, blur: blur ?? 28 },
      wall: localStorage.getItem("glass-wall"),
    });
  } catch { return GLASS_DEFAULTS; }
}
// Opacity: below 50 scales the designed amount toward clear, above 50 takes
// it toward solid. Brightness: brightens what shows through, and lifts the
// fill toward white (or black) by up to 25%, so text keeps its contrast.
const split = (o) => [Math.min(o, 50) / 50, Math.max(o - 50, 0) / 50];
const lift = (b) => [b >= 100 ? "white" : "black", `${Math.min(Math.abs(b - 100) / 2, 25)}%`];
export function glassCss({ win, card }) {
  const [lo, hi] = split(win.opacity);
  const [clo, chi] = split(card.opacity);
  const [l, la] = lift(win.bright);
  const [cl, cla] = lift(card.bright);
  const cardFilter = card.blur > 0 || card.bright !== 100 ? `blur(${card.blur}px) brightness(${card.bright}%)` : "none";
  return `:root:root:root{--o-lo:${lo};--o-hi:${hi};--blur:${win.blur}px;--blur-main:${Math.round((win.blur * 10) / 7)}px;` +
    `--bright:${win.bright}%;--lift:${l};--lift-a:${la};--c-lo:${clo};--c-hi:${chi};--card-filter:${cardFilter};` +
    `--card-lift:${cl};--card-lift-a:${cla}}`;
}
let glass = readGlass();
function paintGlass() {
  if (typeof document === "undefined") return;
  let el = document.getElementById("glass-fx");
  if (!el) { el = document.createElement("style"); el.id = "glass-fx"; document.head.appendChild(el); }
  el.textContent = glassCss(glass);
}
paintGlass();
const glassListeners = new Set();
// setGlass({ win: { blur: 40 } }) changes just that; setGlass(GLASS_DEFAULTS)
// puts everything back.
export function setGlass(change) {
  glass = clean({
    win: { ...glass.win, ...change.win },
    card: { ...glass.card, ...change.card },
    wall: change.wall ?? glass.wall,
    soft: change.soft ?? glass.soft,
  });
  try {
    localStorage.setItem(FX_KEY, JSON.stringify(glass));
    localStorage.setItem(CSS_KEY, glassCss(glass));
    ["glass", "glass-blur", "glass-wall"].forEach((k) => localStorage.removeItem(k));
  } catch { /* private mode */ }
  paintGlass();
  repaintKit();
  glassListeners.forEach((fn) => fn());
}
export const useGlass = () => useSyncExternalStore(
  (fn) => { glassListeners.add(fn); return () => glassListeners.delete(fn); },
  () => glass, () => GLASS_DEFAULTS);
